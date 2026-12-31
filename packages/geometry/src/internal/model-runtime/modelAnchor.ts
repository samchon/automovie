import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IModelForm } from "../model-form/IModelForm";
import { readTrackAt } from "../model-form/readTrackAt";
import { preparePhysicalShapeSupport } from "../physical-shape-reads/preparePhysicalShapeSupport";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import {
  inverse,
  multiply,
  prepareAxisAngle,
  rotateVector,
  turnXYZ,
} from "../rotation/quaternion";
import {
  add,
  cross,
  dot,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { arcStation } from "./arcStation";
import { barStation } from "./barStation";
import { castModelAnchor } from "./castModelAnchor";
import { courseShare } from "./courseShare";
import type { expandModel } from "./expandModel";
import { extrusionEdge } from "./extrusionEdge";
import { extrusionLimb } from "./extrusionLimb";
import { floorContact } from "./floorContact";
import { loftStation } from "./loftStation";
import { mirrorFrame } from "./mirrorFrame";
import { modelPartForms } from "./modelPartForms";
import { modelPartName } from "./modelPartName";
import { modelSurfaceFrame } from "./modelSurfaceFrame";
import { placementExtent } from "./placementExtent";
import { turnToPlane } from "./turnToPlane";

/**
 * The frame an anchor names. Its place and its axes are kept apart until its last reach is
 * applied.
 *
 * @reference [build123d](https://github.com/gumyr/build123d): a location and a rotation
 */
export function modelAnchor(
  anchor: IAutoMovieModelAnchor,
  part: (id: string) => IModelPlacement,
  contact: (id: string, within?: IModelPlacement) => IAutoMovieTransform,
  all: () => Iterable<IModelPlacement>,
  copy?: ReturnType<typeof expandModel>["frame"],
  measure?: (length: number, aperture: number) => void,
  /** Hears of what is wrong in a named part whose anchor still answers. */
  tell?: (part: string, reason: string) => void,
  /** The value of a measure that the model finds by itself. */
  unknown?: (id: string) => number,
): IAutoMovieTransform {
  const name: string | null = modelPartName(anchor.part);
  const placed: IModelPlacement | undefined = name === null
    ? undefined
    : part(name);
  if (placed?.image && (anchor.limb || anchor.station)) {
    const { mirror, of } = placed.image;
    const source: IAutoMovieModelAnchor = {
      ...anchor,
      part: typeof anchor.part === "object" && anchor.part
        ? { ...anchor.part, path: [of, ...anchor.part.path.slice(1)] }
        : of,
    };
    return mirrorFrame(
      modelAnchor(source, part, contact, all, copy, measure, tell, unknown),
      mirror,
      "x",
    );
  }
  let frame: IAutoMovieTransform = placed?.frame ??
    copy?.(anchor, resolve) ??
    identity();
  let forms: readonly IModelForm[] = placed
    ? modelPartForms(placed, anchor.part!)
    : [];
  const feature = typeof anchor.part === "object" && anchor.part
    ? anchor.part.feature
    : undefined;
  const nestedPath = typeof anchor.part === "object" && anchor.part
    ? anchor.part.path.slice(1)
    : [];
  if (
    forms.length === 1 &&
    (!placed?.nested ||
    nestedPath.length ||
    feature !== undefined)
  ) {
    frame = compose(frame, forms[0]!.frame);
    forms = [{ ...forms[0]!, frame: identity() }];
  }
  if (anchor.contact !== undefined) frame = contact(anchor.contact, placed);
  const base: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const bounds = (): IAutoMovieModelProducts.IExtent => placed
    ? placementExtent([{ ...placed, frame: identity(), forms }])
    : placementExtent(all());
  if (anchor.align) {
    // A bar is as long as its line, so its extent is measured only for the other axes.
    let extent: IAutoMovieModelProducts.IExtent | undefined;
    const measured = (): IAutoMovieModelProducts.IExtent => {
      extent ??= bounds();
      return extent;
    };
    let height: number | undefined;
    const shape = placed?.element.shape;
    if (shape && (shape.type === "strut" || shape.type === "oval" ||
      (shape.type === "strap" && "radius" in shape && forms.length === 1))) {
      const geometry = forms[0]!.geometry;
      height = geometry.type === "primitive" && "height" in geometry.shape
        ? geometry.shape.height
        : shape.type === "strap"
          ? measured().max.y - measured().min.y
          : hypotBinary64(
              (shape.to.offset?.x ?? 0) - (shape.from.offset?.x ?? 0),
              (shape.to.offset?.y ?? 0) - (shape.from.offset?.y ?? 0),
              (shape.to.offset?.z ?? 0) - (shape.from.offset?.z ?? 0),
            );
    }
    let centroid: IAutoMovieVector3 | undefined;
    for (const axis of ["x", "y", "z"] as const) {
      const select = anchor.align[axis];
      if (select === undefined) continue;
      if (select === "centroid") {
        if (centroid === undefined) {
          let total: number = 0;
          let cx: number = 0;
          let cy: number = 0;
          let cz: number = 0;
          for (const form of forms) {
            const p: IAutoMovieVector3 = preparePoint({
              position: form.frame.translation, rotation: form.frame.rotation,
            })(form.centroid);
            total += form.volume;
            cx += p.x * form.volume;
            cy += p.y * form.volume;
            cz += p.z * form.volume;
          }
          if (!total) throw new RangeError("An alignment centroid needs a solid");
          centroid = { x: cx / total, y: cy / total, z: cz / total };
        }
        base[axis] = centroid[axis];
      } else {
        const t: number = select === "min"
          ? 0
          : select === "max"
            ? 1
            : select === "center"
              ? 0.5
              : select.share;
        if (t < 0 || t > 1)
          throw new RangeError("Alignment share outside the part");
        const [low, high]: [number, number] = axis === "y" && height !== undefined
          ? [-height / 2, height / 2]
          : [measured().min[axis], measured().max[axis]];
        base[axis] = low + t * (high - low);
      }
    }
  } else if (anchor.cast) {
    frame = castModelAnchor(anchor.cast, frame, resolve, forms);
  } else if (anchor.nearest) {
    frame =
      modelSurfaceFrame(forms, frame, resolve(anchor.nearest).translation);
  } else if (anchor.farthest) {
    const direction = rotateVector(inverse(frame.rotation), anchor.farthest);
    if (dot(direction, direction) <= 0)
      throw new RangeError("A farthest point needs a nonzero direction");
    let best: number = -Infinity;
    for (const form of forms) {
      if (!form.solid) continue;
      const point: IAutoMovieVector3 = preparePhysicalShapeSupport(form.solid)(
        {
          position: form.frame.translation,
          rotation: form.frame.rotation,
        },
        direction,
      );
      const distance: number = dot(point, direction);
      if (distance > best) {
        best = distance;
        Object.assign(base, point);
      }
    }
    // Missing support shapes leave the initial -Infinity sentinel unchanged.
    if (best === -Infinity)
      throw new RangeError("A farthest point needs a support shape");
  } else if (anchor.limb) {
    if (placed?.element.shape.type !== "extrusion" || feature !== undefined)
      throw new RangeError("A limb requires the original extrusion");
    const limb = extrusionLimb(placed.element.shape, anchor.limb);
    measure?.(limb.length, limb.aperture);
    frame = compose(placed.frame, limb.frame);
  } else if (anchor.station && "distance" in anchor.station) {
    const track = forms[0]?.track;
    const { distance } = anchor.station;
    if (!track || distance < 0 || distance > track.length)
      throw new RangeError("Missing or out-of-range track");
    const { position, rotation } = readTrackAt(track, distance);
    frame = compose(frame, facing(position, rotateVector(rotation, { x: 0, y: 1, z: 0 }),
      rotateVector(rotation, { x: 0, y: 0, z: 1 })));
  } else if (anchor.station && "arc" in anchor.station) {
    if (placed?.element.shape.type !== "path" || feature !== undefined)
      throw new RangeError("An arc station requires the original path");
    frame =
      compose(placed.frame, arcStation(placed.element.shape, anchor.station));
  } else if (
    anchor.station &&
    "edge" in anchor.station &&
    anchor.station.edge !== undefined
  ) {
    if (
      placed?.element.shape.type !== "extrusion" ||
      placed.element.shape.course ||
      feature !== undefined
    )
      throw new RangeError("An edge station requires the original outline of a straight extrusion");
    frame =
      compose(placed.frame, extrusionEdge(placed.element.shape.outer, anchor.station));
  } else if (anchor.station && "section" in anchor.station) {
    if (
      !placed ||
      placed.element.shape.type !== "loft" ||
      feature !== undefined
    )
      throw new RangeError("Section stations require the complete solid loft");
    frame = loftStation(placed, anchor.station);
  } else if (
    anchor.station &&
    "at" in anchor.station &&
    placed &&
    anchor.station.edge === undefined
  ) {
    frame = barStation(placed, anchor.station);
  } else if (anchor.touch) {
    frame = floorContact(frame, forms, resolve(anchor.touch.about), anchor.touch.most,
      tell && name !== null ? (reason) => tell(name, reason) : undefined);
  } else if (anchor.station)
    throw new RangeError("The requested anchor needs a resolved section or surface");
  let position: IAutoMovieVector3 = add(
    frame.translation,
    rotateVector(frame.rotation, base),
  );
  const bar = placed?.element.shape;
  if (placed && bar && (!placed.bend || feature === undefined) &&
    (bar.type === "oval" ||
      (bar.type === "strut" &&
      !bar.length &&
      !bar.rim)) &&
    anchor.align && !base.x && !base.z && (anchor.align.y === "min" ||
      anchor.align.y === "max")) {
    // Do not introduce a gap by reconstructing an exact shared endpoint through the bar's rotation.
    const end = anchor.align.y === "min" ? bar.from : bar.to;
    position = preparePoint({ position: placed.frame.translation, rotation: placed.frame.rotation })(
      { x: 0, y: 0, z: 0, ...end.offset });
  }
  if (anchor.spread) {
    const spread = anchor.spread;
    const { index, count } = spread;
    if (index === "copy" || !count || index < 0 || index >= count)
      throw new RangeError("Missing copy index");
    if ("radius" in spread) {
      const angle: number = Math.PI * (3 - Math.sqrt(5)) * index;
      const r: number = spread.radius * Math.sqrt((index + 0.5) / count);
      position =
        add(position, rotateVector(frame.rotation, { x: r * cosBinary64(angle), y: 0, z: r * sinBinary64(angle) }));
    } else {
      const mode = "course" in spread ? spread.course.space : spread.space;
      const t: number = courseShare(index, count, mode);
      if ("to" in spread)
        position =
          add(position, scale(subtract(resolve(spread.to).translation, position), t));
      else {
        const line = spread.course;
        const distance: number = line.length ??
          (spread.spacing ??
          0) * (count -
          1);
        const offset: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        offset[line.along] =
          distance * (t -
          (line.align === "min" ? 0 : line.align === "center" ? 0.5 : 1));
        position = add(position, rotateVector(frame.rotation, offset));
      }
    }
  }
  let axes: IAutoMovieQuaternion = anchor.axes === "model"
    ? identity().rotation
    : frame.rotation;
  if (anchor.offset)
    position =
      add(position, rotateVector(axes, { x: 0, y: 0, z: 0, ...anchor.offset }));
  let turned: boolean = !!anchor.reach;
  for (const move of anchor.moves ?? []) {
    if (!unknown) throw new RangeError("No unknown measure can be read here");
    const value: number = unknown(move.by);
    if ("slide" in move) {
      position = add(position, rotateVector(axes, scale(move.slide, value)));
      continue;
    }
    if (dot(move.turn, move.turn) <= 0)
      throw new RangeError("A turn by an unknown measure needs an axis");
    axes = multiply(axes, prepareAxisAngle(normalize(move.turn))(value));
    turned = true;
  }
  let rotation: IAutoMovieQuaternion = turned ? axes : frame.rotation;
  if (anchor.turn)
    rotation =
      multiply(axes, turnXYZ(anchor.turn));
  if ([anchor.turn, anchor.facing, anchor.until].filter(Boolean).length > 1)
    throw new RangeError("An anchor takes one turn");
  if (anchor.facing) {
    const { out, along } = anchor.facing;
    if (typeof along === "string" || (along && "to" in along)) {
      const x = normalize(
        typeof along === "string"
          ? rotateVector(frame.rotation, {
              x: Number(along === "x"),
              y: Number(along === "y"),
              z: Number(along === "z"),
            })
          : subtract(resolve(along.to).translation, position),
      );
      rotation =
        facing(position, cross(x, cross(rotateVector(axes, out), x)), x).rotation;
    } else rotation =
      multiply(axes, facing(base, out, along ?? { x: 1, y: 0, z: 0 }).rotation);
  }
  if (anchor.until) {
    const { about, point, plane, shortest, within } = anchor.until;
    const angle = turnToPlane(
      position,
      rotateVector(axes, about),
      rotateVector(axes, point),
      resolve(plane),
      shortest,
      within,
    );
    rotation = multiply(axes, prepareAxisAngle(normalize(about))(angle));
  }
  if (anchor.reach)
    position =
      add(position, rotateVector(rotation, { x: 0, y: 0, z: 0, ...anchor.reach }));
  return of(position, rotation);

  function resolve(input: IAutoMovieModelAnchor): IAutoMovieTransform {
    return modelAnchor(
      input,
      part,
      contact,
      all,
      copy,
      undefined,
      tell,
      unknown,
    );
  }
}
