import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";

/** Bundle the production's page for deployment. */
export const BUILD_COMMAND: IHostCommand = {
  name: "build",
  summary: "Bundle the production's page with its own Vite.",
  forms: ["build"],
  options: [],
  notes: [
    "The bundle follows the production's vite.config.ts and adds the SDK's bundling options. Install vite in the production.",
  ],
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    if (args.length !== 0)
      throw new Error(
        `automovie build takes no arguments; received ${args.map((token: string): string => JSON.stringify(token)).join(" ")}. Set build options in vite.config.ts.`,
      );
    const { AutoMovieHostBuild } =
      await import("../../build/AutoMovieHostBuild");
    const { loadProductionDependency } =
      await import("../production/imports/loadProductionDependency");
    await AutoMovieHostBuild.build({
      root,
      vite: loadProductionDependency(root, "vite"),
      signal,
    });
    return 0;
  },
};
