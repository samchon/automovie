import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type { IAutoMovieEvidenceNarrativeProps } from "../../../narrative/IAutoMovieEvidenceNarrativeProps";
import type { IStory } from "../../manuscript/IStory";
import { createRouteStory } from "../../manuscript/createRouteStory";

/** Temporary authored documents for portable production graph tests. */
export class ProductionWorkflowFixture {
  /** Creates an isolated package root which the caller removes in finally. */
  public static create(): string {
    return fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-production-")),
    );
  }

  /** Writes one UTF-8 input without changing any other fixture document. */
  public static write(root: string, file: string, text: string): void {
    const target: string = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, "utf8");
  }

  /** Creates a directory relative to a fixture root. */
  public static mkdir(root: string, relative: string): void {
    fs.mkdirSync(path.join(root, relative), { recursive: true });
  }

  /** Resolves segments relative to a fixture root. */
  public static join(root: string, ...segments: string[]): string {
    return path.join(root, ...segments);
  }

  /** Removes a temporary fixture root created by `create`. */
  public static remove(root: string): void {
    fs.rmSync(root, { recursive: true, force: true });
  }

  /** Runs a synchronous callback against a temporary fixture root and removes it afterwards. */
  public static withRoot<T>(fn: (root: string) => T): T {
    const root: string = ProductionWorkflowFixture.create();
    try {
      return fn(root);
    } finally {
      ProductionWorkflowFixture.remove(root);
    }
  }

  /** Resolves a named route whose stages are disabled unless given. */
  public static story(
    root: string,
    mode: "long" | "short",
    construction: IAutoMovieEvidenceNarrativeProps["construction"] = {},
    scope?: IAutoMovieEvidenceNarrativeProps.ILong["scope"],
  ): IStory {
    return createRouteStory({ location: root }, mode === "long"
      ? { mode, construction, scope }
      : { mode, construction });
  }
}
