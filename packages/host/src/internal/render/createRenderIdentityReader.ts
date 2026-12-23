import * as os from "node:os";
import * as path from "node:path";

import { hashInstalledFile } from "../file/hashInstalledFile";
import { hashText } from "../file/hashText";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { listRenderInputs } from "./listRenderInputs";

/**
 * Read what a render's pictures depend on, apart from the installed packages
 * and the request: the production's files, the browser the environment names
 * and the machine, since another graphics device can draw other pixels.
 *
 * Every file counts, also one the render never opens. An edit of a note then
 * draws frames again, but no file can be forgotten. A file outside the
 * production's folder and its packages counts only through a link.
 *
 * @todo Waits for the page of `render` to report each asset a frame has read
 *   and the graphics device with its driver. Then a frame keeps its own list,
 *   and the machine's name is not needed.
 *
 * @param outputs Folders of this render that hold no input, such as `--out`.
 * @returns A reader that gives another digest once an input has changed.
 */
export function createRenderIdentityReader(props: {
  root: string;
  env: Readonly<Record<string, string | undefined>>;
  outputs: readonly string[];
}): () => Promise<string> {
  const { root } = props;
  const layout: IProductionLayout = readProductionLayout(root);
  const outputs: string[] = [
    ...props.outputs.map((folder: string): string =>
      path.resolve(root, folder),
    ),
    // The folders of the films, the stills, the records and the caches.
    path.dirname(layout.reviews),
    path.dirname(layout.stills("subject")),
    path.dirname(layout.candidate("output")),
    path.dirname(layout.cache("kind")),
    layout.frames,
    path.dirname(layout.receipts),
  ];
  const browser: string | undefined = props.env.CHROME_PATH;
  return async (): Promise<string> =>
    hashText(
      JSON.stringify([
        await listRenderInputs(root, outputs),
        browser === undefined ? null : await hashInstalledFile(browser),
        [os.hostname(), process.platform, process.arch],
      ]),
    );
}
