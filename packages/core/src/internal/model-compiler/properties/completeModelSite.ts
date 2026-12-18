import type {
  IAutoMovieAffordance,
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
  IAutoMovieModelSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { prepareLocalDirection } from "../../rigid-transforms/rigidTransform/prepareLocalDirection";
import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { UP } from "../../vectors/vector3/UP";
import { distance } from "../../vectors/vector3/distance";
import type { IModelBounds } from "../IModelBounds";
import type { IModelContext } from "../IModelContext";
import { findModelLink } from "../bends/findModelLink";
import { findModelMember } from "../findModelMember";
import { placeModelAnchor } from "../placeModelAnchor";
import { readModelAnchor } from "../readModelAnchor";
import { readModelPart } from "../readModelPart";
import { measureModelTorusSegment } from "../shapes/measureModelTorusSegment";
import { measureModelBounds } from "../shapes/measureModelBounds";
import { bearModelBar } from "./bearModelBar";
import { clearModelSolid } from "./clearModelSolid";
import type { IModelClip } from "./IModelClip";
import { clipModelSolid } from "./clipModelSolid";
import { coverModelFace } from "./coverModelFace";
import { cornerModelSolid } from "./cornerModelSolid";
import { readModelFaces } from "./readModelFaces";
import { relateModelPart } from "./relateModelPart";

/**
 * A declared site's fields, each size, outline and load that its parts give
 * computed from them.
 *
 * A size read from a part is its extent along the site's axis, as
 * `support_map_aabb` of Parry `b3c3584ce9`
 * (`src/bounding_volume/aabb_utils.rs`) measures it. One through a part is a
 * ray's way inside it, as `thickness` with `method="ray"` of trimesh
 * `b185452cfb` (`trimesh/proximity.py`) measures a wall. A grip on a torus without a
 * stated length runs along one of its straight segments, and one on a limb takes
 * what the limb measures. That width is the one a hand wraps. A grip that pinches
 * measures the side between the fingers instead (Feix, Bullock and Dollar 2014,
 * IEEE Transactions on Haptics 7(3), "grasped dimension").
 *
 * @param frame The site's frame in the model.
 * @param span The distance between its two ends, or `null`.
 * @throws {Error} If a named part has no such size, face or load.
 */
export function completeModelSite(
  context: IModelContext,
  site: IAutoMovieModelSite,
  frame: IAutoMovieRigidTransform,
  span: number | null = null,
): Omit<IAutoMovieAffordance, "frame" | "rides"> {
  const {
    at,
    to: __,
    rides: _,
    extent,
    outline,
    cover,
    bears,
    length,
    width,
    depth,
    aperture,
    radius,
    ...rest
  } = site;
  const bounds: Map<string, IModelBounds> = new Map();
  const fields: Omit<IAutoMovieAffordance, "frame" | "rides"> = {
    ...rest,
    extent: null,
  };
  if (site.materialPart !== undefined) {
    // A bar that bends is published as its links.
    const { materialPart } = site;
    const link: number | null = findModelLink(
      context,
      materialPart,
      () => frame,
    );
    if (link !== null)
      fields.materialPart = readModelPart(context, materialPart).ids[link]!;
  }

  for (const [name, stated, axis] of [
    ["length", length, "x"],
    ["width", width, "x"],
    ["depth", depth, "z"],
    ["aperture", aperture, "z"],
    ["radius", radius, "z"],
  ] as const)
    if (stated !== undefined)
      fields[name] =
        typeof stated === "number"
          ? stated
          : "through" in stated
            ? passThrough(stated.through)
            : "between" in stated
              ? separate(stated.between)
              : measure(stated.part, axis) / (name === "radius" ? 2 : 1);
  if (span !== null) fields.length ??= span;
  if (at.part !== null && (site.kind === "handle" || site.kind === "bar")) {
    if (at.limb !== undefined) {
      const limb = readModelPart(context, at.part).limb!(at.limb);
      fields.length ??= limb.length;
      if (
        fields.aperture === undefined &&
        (site.grip === "precision" || site.grip === "lateral")
      )
        throw new Error(
          `a ${site.grip} grip pinches two sides of the limb, so state its aperture`,
        );
      fields.aperture ??= limb.aperture;
    } else if (fields.length === undefined) {
      const { member, inner } = findModelMember(context, at.part);
      const shape: IAutoMovieModelShape | undefined = member.element?.shape;
      if (inner === null && shape?.type === "torus")
        fields.length = measureModelTorusSegment(shape);
    }
  }

  if (cover !== undefined) {
    if (extent !== undefined || outline !== undefined)
      throw new Error("it may state only one of cover, extent and outline");
    const { x, z } = coverModelFace(
      spanFaces(),
      cover.clear.flatMap(seeFromAbove),
    );
    if (site.kind === "stack-top")
      fields.extent = [
        { x: -x, y: 0, z: -z },
        { x, y: 0, z: -z },
        { x, y: 0, z },
        { x: -x, y: 0, z },
      ];
    else {
      fields.width ??= 2 * x;
      fields.depth ??= 2 * z;
    }
  } else if (site.kind === "stack-top")
    fields.extent =
      extent === undefined ? spanFaces() : extent.map((point) => ({ ...point }));
  else if (extent !== undefined) fields.extent = extent.map((p) => ({ ...p }));

  if (outline === "face") {
    const face: IAutoMovieVector3[] = readFace();
    fields.outline = face;
    fields.width ??= 2 * Math.max(...face.map(({ x }) => Math.abs(x)));
    fields.depth ??= 2 * Math.max(...face.map(({ z }) => Math.abs(z)));
  } else if (outline !== undefined)
    fields.outline = outline.map((point) => ({ ...point }));

  if (site.kind === "circular-aperture" && radius === undefined)
    fields.radius = clearParts();

  if (bears !== undefined) {
    if (site.load !== undefined)
      throw new Error("it may state only one of load and bears");
    const bar: string | null = site.materialPart ?? at.part;
    if (bar === null)
      throw new Error("a load needs the bar that bears it as its materialPart");
    readModelAnchor(context, bears.root, new Set(), [site.id]);
    fields.load = bearModelBar(
      relateModelPart(context, bar, frame),
      prepareLocalPoint(frame)(placeModelAnchor(context, bears.root).position),
      bears.rupture,
    );
  }
  return fields;

  function measure(part: string, axis: "x" | "z"): number {
    let known: IModelBounds | undefined = bounds.get(part);
    if (known === undefined) {
      const measured: IModelBounds | null = measureModelBounds(
        relateModelPart(context, part, frame),
      );
      if (measured === null)
        throw new Error(`"${part}" has no shape to take a size from`);
      bounds.set(part, (known = measured));
    }
    return known.max[axis] - known.min[axis];
  }

  /**
   * The length of the site's `+Y` inside a part, from the site's origin on. A
   * line along the seam of two solids lies in both and counts once.
   */
  function passThrough(part: string): number {
    const clips: IModelClip[] = relateModelPart(context, part, frame)
      .solids.map(([solid, place]): IModelClip | null =>
        clipModelSolid(
          solid,
          prepareLocalPoint(place)({ x: 0, y: 0, z: 0 }),
          prepareLocalDirection(place)(UP),
        ),
      )
      .filter((clip: IModelClip | null): clip is IModelClip => clip !== null)
      .sort((a, b): number => a.enter.along - b.enter.along);
    let inside: number = 0;
    let reached: number = 0;
    for (const { enter, exit } of clips)
      if (exit.along > reached) {
        inside += exit.along - Math.max(reached, enter.along);
        reached = exit.along;
      }
    if (!(inside > 0)) throw new Error(`its line passes through no "${part}"`);
    return inside;
  }

  function separate(
    ends: readonly [IAutoMovieModelAnchor, IAutoMovieModelAnchor],
  ): number {
    const [a, b] = ends.map((end: IAutoMovieModelAnchor): IAutoMovieVector3 => {
      readModelAnchor(context, end, new Set(), [site.id]);
      return placeModelAnchor(context, end).position;
    });
    return distance(a!, b!);
  }

  /** The convex outlines of a part's solids, seen along the site's `+Y`. */
  function seeFromAbove(part: string): IAutoMovieVector3[][] {
    const outlines: IAutoMovieVector3[][] = relateModelPart(
      context,
      part,
      frame,
    ).solids.map(([solid, place]) =>
      prepareConvexHull2D()(cornerModelSolid(solid).map(preparePoint(place))),
    );
    if (outlines.length === 0 || outlines.some(({ length }) => length < 3))
      throw new Error(`"${part}" has no corners to keep the site clear of`);
    return outlines;
  }

  /** The outlines its own part covers of the site's plane. */
  function facePart(): IAutoMovieVector3[][] {
    if (at.part === null)
      throw new Error("only a site on a part takes its outline from a face");
    return readModelFaces(relateModelPart(context, at.part, frame).solids);
  }

  /** The convex outline around every face on the plane. */
  function spanFaces(): IAutoMovieVector3[] {
    const around: IAutoMovieVector3[] = prepareConvexHull2D()(facePart().flat());
    if (around.length < 3)
      throw new Error(
        "no flat face of its part lies on the site, so state its extent",
      );
    return around;
  }

  function readFace(): IAutoMovieVector3[] {
    const faces: IAutoMovieVector3[][] = facePart().filter(
      (face: IAutoMovieVector3[]): boolean => face.length >= 3,
    );
    if (faces.length !== 1)
      throw new Error(
        `${faces.length} flat faces of its part lie on the site, so state its outline`,
      );
    return faces[0]!;
  }

  /** The radius of the largest circle about the site that no solid enters. */
  function clearParts(): number {
    let clear: number = Infinity;
    for (const id of context.members.keys())
      for (const [solid, place] of relateModelPart(context, id, frame).solids) {
        const reach: number | null = clearModelSolid(solid, place);
        if (reach === 0)
          throw new Error(`"${id}" covers the middle of the opening`);
        if (reach !== null) clear = Math.min(clear, reach);
      }
    if (clear === Infinity)
      throw new Error("no part bounds the opening, so state its radius");
    return clear;
  }
}
