import type {
  IAutoMovieMeshTarget,
  IAutoMovieModelShapePattern,
} from "@automovie/interface";

import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import type { INetPanel } from "../net-strings/INetPanel";
import { netLine } from "../net-strings/netLine";
import { openingPanel } from "../net-strings/openingPanel";
import { pushNetString } from "../net-strings/pushNetString";
import { surfacePanel } from "../net-strings/surfacePanel";
import { closedMoments } from "../vessel-contents/closedMoments";
import type { IModelForm } from "./IModelForm";
import { meshForm } from "./meshForm";

/**
 * Draw every family of strings over the panel of a net, and tell where strings double back.
 *
 * Each string is a closed bar, and the matter of the net is the sum of all of them. Where two
 * strings cross at one height, what they share counts twice: the square of the width times the
 * depth. Of two families at one pitch that is half the width over the pitch of the whole, a
 * fortieth for a string of 2 mm every 40 mm. Strings that pass each other by an `offset` or a
 * weave share nothing.
 */
export function netForm(
  rule: IAutoMovieModelShapePattern.IStrings,
  tell: (reason: string) => void,
  moments: boolean = true,
): IModelForm {
  const { width, depth, panel, weave } = rule;
  if (width <= 0 || depth <= 0)
    throw new RangeError("A net needs positive thread dimensions");
  const surface: INetPanel = "outline" in panel
    ? openingPanel(panel)
    : surfacePanel(panel);
  const families = rule.families.map(({ offset, seat, ...family }) =>
    ({ ...surface.lay(family), offset, seat }));
  const mesh: IAutoMovieMeshTarget = emptyMeshTarget();
  let folds: number = 0;
  for (const [i, family] of families.entries())
    for (const string of family.strings)
      folds +=
        pushNetString(mesh, netLine(surface, families, i, string, weave ? depth / 2 : 0), width, depth);
  if (!mesh.indices.length)
    throw new RangeError("No string of the net crosses its panel");
  if (folds)
    tell(`The panel of the net doubles back. Its strings are cut off square there, at ${folds} places`);
  // The triangles stand in order with three corners of their own each, as the moments read them.
  const base: IModelForm = meshForm(
    { type: "mesh", mesh: { ...mesh, skin: null } },
    undefined,
    undefined,
    moments,
  );
  return moments ? { ...base, ...closedMoments(mesh.positions) } : base;
}
