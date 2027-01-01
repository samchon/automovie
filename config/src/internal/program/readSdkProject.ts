import fs from "node:fs";
import path from "node:path";
import { API, JsxEmit, ModuleKind, type Project, type Snapshot } from "typescript/sync";

/**
 * Read the TypeScript program of the SDK packages and close it afterwards.
 *
 * @param root The repository's folder.
 * @param built Inspect emitted declarations instead of workspace sources.
 * @param inspect Reads the program, which is gone once this returns.
 * @returns What `inspect` returns.
 */
export function readSdkProject<T>(
  root: string,
  built: boolean,
  inspect: (project: Project) => T,
): T {
  // Workspace imports resolve to source. The installed consumer separately
  // checks the packed declarations through the published exports.
  const rootFiles: string[] = fs.globSync(
    built
      ? "packages/*/lib/**/*.d.{ts,mts,cts}"
      : ["packages/*/src", "test/src", "website/src"].map(
          (folder: string): string => `${folder}/**/*.{ts,tsx,mts,cts}`,
        ),
    { cwd: root, exclude: ["**/node_modules/**"] },
  ).map((file: string): string => path.resolve(root, file));
  const api: API = new API({ cwd: root });
  try {
    const snapshot: Snapshot = api.createSnapshot({
      createPrograms: [{
        rootFiles,
        compilerOptions: {
          noEmit: true,
          noResolve: !built,
          noLib: true,
          types: ["*"],
          jsx: JsxEmit.ReactJSX,
          module: ModuleKind.Preserve,
        },
      }],
    });
    try {
      const project: Project | undefined = snapshot.getProjects()[0];
      if (project === undefined) throw new Error("Could not open the SDK program");
      return inspect(project);
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}
