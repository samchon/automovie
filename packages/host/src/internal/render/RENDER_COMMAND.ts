import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PAGE_NOTES } from "../page/PAGE_NOTES";
import { RENDER_DRAFT_OPTIONS } from "./RENDER_DRAFT_OPTIONS";
import { RENDER_OPTIONS } from "./RENDER_OPTIONS";

/** Draw and encode one production subject. */
export const RENDER_COMMAND: IHostCommand = {
  name: "render",
  summary: "Draw one subject and encode it as a video with its report.",
  forms: [
    "render --module <file> [--subject <name>] [--passes <passes>] [options]",
    "render --draft --module <file> [--subject <name>] [--from <s>] [--to <s>]",
    "                 [--views <view>] [options] [<inspection request>]",
  ],
  options: [...RENDER_OPTIONS, ...RENDER_DRAFT_OPTIONS],
  notes: [
    "Install @automovie/render, vite, playwright-core and FFmpeg in the production.",
    "--subject may be omitted when the module offers one subject. --passes draws control channels beside the film at every frame. A draft takes the inspection keys of the request grammar.",
    ...PAGE_NOTES,
  ],
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { runRenderCommand } = await import("./runRenderCommand");
    return runRenderCommand({ root, args, env: process.env });
  },
};
