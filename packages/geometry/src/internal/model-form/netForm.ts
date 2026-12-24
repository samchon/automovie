import type {
  IAutoMovieMeshTarget,
  IAutoMovieModelShapeNet,
} from "@automovie/interface";

import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import type { INetPanel } from "../net-strings/INetPanel";
import { netLine } from "../net-strings/netLine";
import { openingPanel } from "../net-strings/openingPanel";
import { pushNetString } from "../net-strings/pushNetString";
import { surfacePanel } from "../net-strings/surfacePanel";
import type { IModelForm } from "./IModelForm";
import { meshForm } from "./meshForm";

/** Draw every family of strings over the panel of a net. */
export function netForm(shape: IAutoMovieModelShapeNet): IModelForm {
  const { width, depth, panel, strings, weave } = shape;
  if (width <= 0 || depth <= 0)
    throw new RangeError("A net needs positive thread dimensions");
  const surface: INetPanel = "outline" in panel ? openingPanel(panel) : surfacePanel(panel);
  const families = strings.map(({ offset, seat, ...family }) =>
    ({ ...surface.lay(family), offset, seat }));
  const mesh: IAutoMovieMeshTarget = emptyMeshTarget();
  for (const [i, family] of families.entries())
    for (const string of family.strings)
      pushNetString(mesh, netLine(surface, families, i, string, weave ? depth / 2 : 0), width, depth);
  if (!mesh.indices.length)
    throw new RangeError("No string of the net crosses its panel");
  return meshForm({ type: "mesh", mesh: { ...mesh, skin: null } }, false);
}
