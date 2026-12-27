import type {
  IAutoMovieModelPlaceSite,
  IAutoMovieModelSite,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { siteSurface } from "../affordance-admission/siteSurface";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { torusPlan } from "../model-form/torusPlan";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { rotateVector } from "../rotation/quaternion";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import { modelPartForms } from "./modelPartForms";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";
import { siteCover } from "./siteCover";
import { siteFace } from "./siteFace";
import { siteRadius } from "./siteRadius";
import { siteSize } from "./siteSize";
import { statedSurface } from "./statedSurface";

export function modelSite(
  site: IAutoMovieModelSite, layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
): IAutoMovieModelPlaceSite {
  const { at, to, rides, extent, outline, cover, bears, length: span, width, height, depth, aperture, radius, passes: _, surface, ...spec } = site;
  let limbLength: number | undefined;
  let limbAperture: number | undefined;
  let frame: IAutoMovieTransform = layout.anchor(at, (length, aperture) => {
    limbLength = length;
    limbAperture = aperture;
  });
  const part: string | null = modelPartName(at.part);
  const owner = rides !== undefined ? rides : part && owners.get(part);
  let distance: number | undefined;
  if (to) {
    const end: IAutoMovieVector3 = layout.anchor(to).translation;
    const x: IAutoMovieVector3 = subtract(end, frame.translation);
    const y: IAutoMovieVector3 = rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    distance = length(x);
    frame =
      facing(scale(add(end, frame.translation), 0.5), normalize(cross(x, cross(y, x))), x);
  }
  const result: IAutoMovieModelPlaceSite = {
    ...spec,
    frame,
    extent: extent ? [...extent] : null,
    ...(owner ? { rides: owner } : {}),
  };
  if (span !== undefined || distance !== undefined)
    result.length = span === undefined ? distance! : size(span, "x");
  if (width !== undefined) result.width = size(width, "x");
  if (height !== undefined) {
    result.height = size(height, "y");
    // Computed site height can overflow to Infinity.
    if (result.height <= 0 || Math.abs(result.height) === Infinity)
      throw new RangeError("Specify a finite positive site height in metres");
  }
  if (depth !== undefined) result.depth = size(depth, "z");
  if (aperture !== undefined) result.aperture = size(aperture, "z");
  if (radius !== undefined) result.radius = siteRadius(layout, radius, frame);
  // A site that states nothing of its form is as long and as thick as the limb or link it lies on.
  if (
    !surface &&
    !cover &&
    !extent &&
    !outline &&
    width === undefined &&
    depth === undefined &&
    height === undefined
  ) {
    if (limbLength !== undefined) result.length ??= limbLength;
    if (limbAperture !== undefined) result.aperture ??= limbAperture;
    const support = part === null ? undefined : layout.placed.get(part);
    if (support?.element.shape.type === "torus" && result.length === undefined)
      result.length = torusPlan(support.element.shape).chord;
    if (result.length !== undefined)
      result.surface = siteSurface(result).surface;
  }
  if (surface) result.surface = statedSurface(surface, at, frame, layout);
  if (outline && outline !== "face") result.outline = [...outline];
  if (bears) {
    const id = site.materialPart ?? part;
    const carrier = id === null ? undefined : layout.placed.get(id);
    const bar = carrier?.forms[0];
    if (!carrier || carrier.forms.length !== 1 || bar?.geometry.type !== "primitive" ||
      bar.geometry.shape.type !== "cylinder" || result.load !== undefined)
      throw new RangeError("Bearing strength needs one solid round bar without a stated load");
    const axis = rotateVector(compose(carrier.frame, bar.frame).rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    const arm = Math.abs(
      dot(
        axis,
        subtract(frame.translation, layout.anchor(bears.root).translation),
      ),
    );
    // M = force * arm = rupture * I / r. Integrating y² over the disc gives I = πr⁴/4.
    const load = bears.rupture * Math.PI * powBinary64(bar.geometry.shape.radius, 3) /
      (4 *
      arm);
    // Dividing bending moment by a tiny or zero lever arm can overflow to Infinity.
    if (load <= 0 || Math.abs(load) === Infinity)
      throw new RangeError("Invalid rupture stress or lever arm");
    result.load = load;
  }
  if (cover || outline === "face") {
    const support = part === null ? undefined : layout.placed.get(part);
    if (!support || !at.part)
      throw new RangeError("A support needs one carrying face");
    const forms = modelPartForms(support, at.part);
    if (forms.length !== 1)
      throw new RangeError("A support needs one carrying face");
    const local = prepareRelative({
      position: frame.translation,
      rotation: frame.rotation,
    });
    const up = rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
    // The site and carrier origins were independently rounded on their way to model space.
    const originError = Number.EPSILON * (Math.abs(up.x * frame.translation.x) +
      Math.abs(up.y * frame.translation.y) + Math.abs(up.z * frame.translation.z));
    const face = siteFace(local, support.frame, forms[0]!, false, originError);
    const area = cover
      ? siteCover(
          face,
          cover.clear.flatMap((id) => {
            const wall = layout.placed.get(id);
            if (!wall) throw new RangeError(`Missing wall ${id}`);
            return wall.forms.map((form) =>
              siteFace(local, wall.frame, form, true, originError),
            );
          }),
        )
      : face.reverse();
    if (outline === "face" && cover) result.outline = face.reverse();
    else result.outline ??= area;
    result.width ??= spanOf("x");
    result.depth ??= spanOf("z");

    function spanOf(axis: "x" | "z"): number {
      let low = Infinity;
      let high = -Infinity;
      for (const p of area) {
        low = Math.min(low, p[axis]);
        high = Math.max(high, p[axis]);
      }
      return high - low;
    }
  }
  return result;

  /** A size along an axis of the site. */
  function size(
    value: IAutoMovieModelSite.Size,
    axis: "x" | "y" | "z",
  ): number {
    return siteSize(layout, value, axis, frame);
  }
}
