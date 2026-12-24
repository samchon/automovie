import type {
  IAutoMovieAffordanceSite,
  IAutoMovieAffordanceSurface,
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
import { identity } from "../rigid-transforms/transform/identity";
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
import type { IModelPlacement } from "./IModelPlacement";
import { modelPartForms } from "./modelPartForms";
import { modelPartName } from "./modelPartName";
import { partSpan } from "./partSpan";
import type { placeModel } from "./placeModel";
import { siteCover } from "./siteCover";
import { siteFace } from "./siteFace";
import { siteFacing } from "./siteFacing";
import { siteThickness } from "./siteThickness";

export function modelSite(
  site: IAutoMovieModelSite, layout: ReturnType<typeof placeModel>, owners: ReadonlyMap<string, string>,
): IAutoMovieAffordanceSite {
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
  const result: IAutoMovieAffordanceSite = {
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
  if (radius !== undefined) result.radius = radiusOf(radius);
  // A site that states nothing of its form is as long and as thick as the limb or link it lies on.
  if (!surface && !cover && !extent && !outline && width === undefined && depth === undefined && height === undefined) {
    if (limbLength !== undefined) result.length ??= limbLength;
    if (limbAperture !== undefined) result.aperture ??= limbAperture;
    const support = part === null ? undefined : layout.placed.get(part);
    if (support?.element.shape.type === "torus" && result.length === undefined)
      result.length = torusPlan(support.element.shape).chord;
    if (result.length !== undefined) result.surface = siteSurface(result).surface;
  }
  if (surface) result.surface = surfaceOf(surface);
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

  /** The surface with its sizes as numbers, which parts give along its own axes. */
  function surfaceOf(
    stated: NonNullable<IAutoMovieModelSite["surface"]>,
  ): IAutoMovieAffordanceSurface {
    if (stated.type === "facing") {
      const carrier = part === null ? undefined : layout.placed.get(part);
      if (!carrier || !at.part)
        throw new RangeError("Faces that look one way need the part that has them");
      return siteFacing(stated, frame, carrier.frame, modelPartForms(carrier, at.part));
    }
    const laid = stated.frame && { frame: stated.frame };
    const own: IAutoMovieTransform = stated.frame === undefined
      ? frame
      : compose(frame, {
          ...identity(),
          translation: stated.frame.position,
          rotation: stated.frame.rotation,
        });
    switch (stated.type) {
      case "point":
      case "line":
      case "patch":
        return stated;
      case "span": {
        const half: number = size(stated.length, "x", own) / 2;
        return {
          ...laid,
          type: "line",
          points: [
            { x: 0 - half, y: 0, z: 0 },
            { x: half, y: 0, z: 0 },
          ],
          closed: false,
          radius: stated.radius === undefined ? 0 : radiusOf(stated.radius, own),
        };
      }
      case "rectangle": {
        const x: number = size(stated.width, "x", own) / 2;
        const z: number = size(stated.depth, "z", own) / 2;
        return {
          ...laid,
          type: "patch",
          outline: [
            { x: 0 - x, z: 0 - z },
            { x, z: 0 - z },
            { x, z },
            { x: 0 - x, z },
          ],
        };
      }
    }
  }

  /** A radius, for which a part gives half its size. */
  function radiusOf(
    value: IAutoMovieModelSite.Size,
    along?: IAutoMovieTransform,
  ): number {
    return size(value, "z", along) /
      (typeof value === "object" && "part" in value ? 2 : 1);
  }

  /** A size along an axis of the site, or of the given frame. */
  function size(
    value: IAutoMovieModelSite.Size,
    axis: "x" | "y" | "z",
    along: IAutoMovieTransform = frame,
  ): number {
    if (typeof value === "number") return value;
    if ("between" in value) return length(subtract(layout.anchor(value.between[0]).translation,
      layout.anchor(value.between[1]).translation));
    if ("through" in value) {
      const piece = layout.placed.get(value.through);
      if (!piece || piece.element.drawn)
        throw new RangeError(`Unknown solid ${value.through}`);
      return siteThickness(along, piece);
    }
    const [min, max] = interval(value.part, axis, along);
    return max - min;
  }

  function interval(
    id: string,
    axis: "x" | "y" | "z",
    along: IAutoMovieTransform,
  ): [number, number] {
    const piece: IModelPlacement | undefined = layout.placed.get(id);
    if (!piece) throw new RangeError(`Unknown site support ${id}`);
    const direction: IAutoMovieVector3 = rotateVector(along.rotation, {
      x: Number(axis === "x"),
      y: Number(axis === "y"),
      z: Number(axis === "z"),
    });
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const form of piece.forms) {
      const [a, b] = partSpan(
        form.geometry,
        compose(piece.frame, form.frame),
        direction,
      );
      low = Math.min(low, a);
      high = Math.max(high, b);
    }
    const zero: number = dot(direction, along.translation);
    return [low - zero, high - zero];
  }
}
