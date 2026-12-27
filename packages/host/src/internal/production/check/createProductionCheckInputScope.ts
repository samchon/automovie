import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { isProductionCheckPathWithin } from "../imports/isProductionCheckPathWithin";
import type { ICreateProductionCheckInputScopeResult } from "./ICreateProductionCheckInputScopeResult";

/**
 * Resolve explicitly named verification inputs to files in the production or
 * its Git checkout. Check the named path and the actual destination so a link
 * cannot redirect the verifier beyond those boundaries. Discover the checkout
 * only when a declared file, or a capture record proved current by its Git
 * revision, needs it.
 *
 * @param root The production directory.
 * @returns Lazy production and checkout directories and an input resolver.
 */
export function createProductionCheckInputScope(
  root: string,
): ICreateProductionCheckInputScopeResult {
  let projectDirectory: Promise<string> | undefined;
  let checkoutDirectory: Promise<string | null> | undefined;
  // Checks share the files of their modules, and each is read before and after it runs.
  const hash: InstalledFileHash = createInstalledFileHash();
  function project(): Promise<string> {
    return (projectDirectory ??= fs.realpath(root));
  }
  function checkout(): Promise<string | null> {
    return (checkoutDirectory ??= project().then(findCheckout));
  }
  async function admits(directory: string, file: string): Promise<boolean> {
    if (isProductionCheckPathWithin(directory, file)) return true;
    const worktree: string | null = await checkout();
    return worktree !== null && isProductionCheckPathWithin(worktree, file);
  }
  async function resolve(
    name: string,
  ): Promise<readonly [relative: string, actual: string]> {
    if (path.isAbsolute(name) || path.win32.parse(name).root !== "")
      throw new Error(`Verification input must be project-relative: ${name}.`);
    const directory: string = await project();
    const file: string = path.resolve(directory, name);
    if (!(await admits(directory, file)))
      throw new Error(
        `Verification input is outside the project and its Git checkout: ${name}.`,
      );
    const actual: string = await fs.realpath(file);
    if (!(await admits(directory, actual)))
      throw new Error(
        `Verification input resolves outside the project and its Git checkout: ${name}.`,
      );
    return [path.relative(directory, file), actual];
  }
  return {
    project,
    checkout,
    verifySources: async (
      sources: ReadonlyMap<string, string>,
    ): Promise<void> => {
      for (const [name, loaded] of sources) {
        const [relative, actual]: readonly [relative: string, actual: string] =
          await resolve(name);
        const current: string | null = await hash(actual);
        if (current !== loaded) throw changedSource(relative);
      }
    },
    hashInputs: async (
      names,
      module,
    ): Promise<readonly (readonly [string, string])[]> => {
      const source: string | undefined = module?.source;
      const graph: ReadonlyMap<string, string> | undefined = module?.sources?.(
        source === undefined ? undefined : (await resolve(source))[1],
      );
      if (names.length === 0 && source === undefined && graph === undefined)
        throw new Error(
          "Declare the scoped input files to establish result currentness.",
        );

      const inputs: [string, string][] = [];
      for (const name of new Set([
        ...names,
        ...(graph?.keys() ?? (source === undefined ? [] : [source])),
      ])) {
        const [relative, actual]: readonly [relative: string, actual: string] =
          await resolve(name);
        const digest: string | null = await hash(actual);
        if (digest === null)
          throw new Error(`Verification input is no file: ${name}.`);
        const loaded: string | undefined = graph?.get(relative);
        if (loaded !== undefined && digest !== loaded)
          throw changedSource(relative);
        inputs.push([relative, digest]);
      }
      return inputs;
    },
  };
}

function changedSource(relative: string): Error {
  return new Error(
    `Verification source changed after it loaded: ${relative}. Run check again.`,
  );
}

/**
 * Locate the owning Git worktree without scanning its working files.
 */
async function findCheckout(project: string): Promise<string | null> {
  try {
    const top: string = execFileSync(
      "git",
      ["-C", project, "rev-parse", "--show-toplevel"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        windowsHide: true,
      },
    ).replace(/\r?\n$/u, "");
    if (!path.isAbsolute(top)) return null;
    const directory: string = await fs.realpath(top);
    return isProductionCheckPathWithin(directory, project) ? directory : null;
  } catch {
    return null;
  }
}
