import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { IRigPart } from "./IRigPart";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { refuseName } from "./refuseName";

/** Find the frame in a link that the name of a link or of a site means. */
export function readRigFrame(
  { rig, names, places }: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  name: string,
): IAutoMovieResolvedRig.IFixed | null {
  const found: IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(
    name,
  );
  if (found === undefined) {
    refuseName(report, segments, name, "a link or a site", names.frames.keys());
    return null;
  }
  if (found.kind === "link")
    return { link: places[found.index]!, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  const owner: IAutoMovieRigSite.IOwner | null = found.kind === "site"
    ? rig.sites![found.index]!.on
    : null;
  if (owner?.type === "link") {
    const link: IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(
      owner.id,
    );
    // A site without its link is reported at the site.
    return link?.kind === "link"
      ? { link: places[link.index]!, transform: owner.frame }
      : null;
  }
  addFinding(report, {
    kind: "unsupported",
    segments,
    value: name,
    expected: "A frame that is rigid in a link",
    reason: `"${name}" follows the matter of a loose part.`,
    fix: "Name a link or a site on a link.",
  });
  return null;
}
