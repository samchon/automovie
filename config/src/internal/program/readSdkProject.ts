import path from "node:path";
import { createFileSystemLayer } from "typescript/fs";
import { API, type Project, type Snapshot } from "typescript/sync";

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
  // Keep inspection independent of a package's emit exclusions. Only the
  // project definition lives in memory, so imports follow real workspace links.
  const file: string = path.join(root, "tsconfig.json");
  const config: string = JSON.stringify({
    compilerOptions: {
      noEmit: true,
      noResolve: true,
      noLib: true,
      types: ["*"],
      jsx: "react-jsx",
      module: "preserve",
      customConditions: built ? ["automovie-build"] : [],
    },
    include: built
      ? ["packages/*/lib/**/*.d.ts", "packages/*/lib/**/*.d.mts", "packages/*/lib/**/*.d.cts"]
      : ["packages/*/src", "test/src", "website/src"],
  });
  const api: API = new API({ cwd: root });
  try {
    const snapshot: Snapshot = api.createSnapshot({
      openProjects: [file],
      fileSystem: createFileSystemLayer([[file, config]]),
    });
    try {
      const project: Project | undefined = snapshot.getConfiguredProject(file);
      if (project === undefined) throw new Error(`Could not open ${file}`);
      return inspect(project);
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}
