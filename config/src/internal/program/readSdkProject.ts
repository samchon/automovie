import path from "node:path";
import { API, type Project, type Snapshot } from "typescript/sync";

/**
 * Read the TypeScript program of the SDK packages and close it afterwards.
 *
 * @param root The repository's folder.
 * @param config The program's file below `config/`.
 * @param inspect Reads the program, which is gone once this returns.
 * @returns What `inspect` returns.
 */
export function readSdkProject<T>(
  root: string,
  config: string,
  inspect: (project: Project) => T,
): T {
  const file: string = path.join(root, "config", config);
  const api: API = new API({ cwd: root });
  try {
    const snapshot: Snapshot = api.createSnapshot({ openProjects: [file] });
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
