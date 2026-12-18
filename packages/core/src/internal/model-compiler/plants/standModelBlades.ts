import type {
  IAutoMovieModelShapeFoliage,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { facing } from "../../rigid-transforms/transform/facing";
import { cross, subtract } from "../../vectors/vector3";
import type { IModelContext } from "../IModelContext";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { placeModelAnchor } from "../placeModelAnchor";
import { type IModelPartReading, readModelPart } from "../readModelPart";
import type { IModelGrownLimb } from "./IModelGrownLimb";
import { MODEL_PLANT_TRIANGLES } from "./MODEL_PLANT_TRIANGLES";
import type { IModelBlade } from "./prepareModelBlade";
import { prepareModelDraw } from "./prepareModelDraw";
import { type IModelShoot, spreadModelShoots } from "./spreadModelShoots";

/** Where one blade stands before it varies. */
export interface IModelBladePlace {
  /** Its base, whose `+Y` is the axis, twig or normal it leans off. */
  readonly frame: IAutoMovieRigidTransform;

  /** Turn about that, degrees; at 0 it leans to the frame's `+Z`. */
  readonly turn: number;

  /** Angle off it, degrees. */
  readonly pitch: number;

  /** Factor on its length and width. */
  readonly size: number;
}

/** The places of a foliage's blades and the frame they are given in. */
export interface IModelBladePlaces {
  /** The foliage's frame in the model. */
  readonly frame: IAutoMovieRigidTransform;

  /** One entry per blade. */
  readonly places: readonly IModelBladePlace[];

  /** Metres per unit the blade is measured in. */
  readonly scale: number;
}

/**
 * Work out where a foliage's blades stand.
 *
 * - `rosette`: `nodegroup_phyllo_points` of Infinigen `3a33ea7191`
 *   (`src/infinigen/assets/objects/grassland/flower.py`), which turns each point
 *   by its number and runs distance and pitch from the first to the last.
 * - `twigs`: {@link spreadModelShoots}, as `generateLeaves` of ez-tree.
 * - `cover`: `MeshSurfaceSampler` of three.js `r180`
 *   (`examples/jsm/math/MeshSurfaceSampler.js`), which picks a triangle by its
 *   area and folds a point of the unit square into it. The picks are spread over
 *   equal shares of the area, as ez-tree spreads its leaves over a limb.
 *
 * @throws {Error} If a count or angle is invalid, or the part is none that bears
 *   blades so.
 */
export function standModelBlades(
  context: IModelContext,
  place: IAutoMovieModelShapeFoliage["place"],
  blade: IModelBlade,
  identity: readonly number[],
): IModelBladePlaces {
  switch (place.type) {
    case "rosette":
      return {
        frame: placeModelAnchor(context, place.at),
        places: rosette(place, blade),
        scale: 1,
      };
    case "twigs": {
      const { growth, frame } = read(context, place.part);
      if (growth === undefined) throw new Error(`"${place.part}" is no growth, so it has no twigs`);
      const { limbs } = growth;
      const scale: number = place.scaled === true ? growth.scale : 1;
      const top: number = Math.max(...limbs.map((limb: IModelGrownLimb): number => limb.level));
      const twigs: IModelGrownLimb[] = limbs.filter((limb) => limb.level === top);
      admit(twigs.length * place.count, blade);
      return {
        frame,
        places: twigs.flatMap((twig: IModelGrownLimb): IModelBladePlace[] =>
          spreadModelShoots(prepareModelDraw(...identity, twig.key), twig.rings, place).map(
            ({ position, rotation, turn }: IModelShoot): IModelBladePlace => ({
              frame: { position, rotation },
              turn,
              pitch: place.pitch,
              size: scale,
            }),
          ),
        ),
        scale,
      };
    }
    case "cover": {
      const { faces, frame } = read(context, place.part);
      if (faces === null) throw new Error(`"${place.part}" is no single convex cell to cover`);
      return { frame, places: cover(place, blade, faces, prepareModelDraw(...identity)), scale: 1 };
    }
  }
}

/** A part that bears blades, with its frame in the model. */
function read(
  context: IModelContext,
  name: string,
): {
  frame: IAutoMovieRigidTransform;
  growth: IModelPartReading["growth"];
  faces: readonly IAutoMoviePhysicalHullFaces.IFace[] | null;
} {
  const part: IModelPartReading = readModelPart(context, name);
  const [only] = part.solids;
  const whole: boolean = part.solids.length === 1 && only![0].cell !== null;
  return {
    frame: prepareCompose(part.member.frame!)(
      prepareCompose(part.frame)(whole ? only![1] : MODEL_ORIGIN),
    ),
    growth: part.growth,
    faces: whole ? only![0].cell!.hull.faces : null,
  };
}

function rosette(
  { count, divergence, radius, pitch, size }: IAutoMovieModelShapeFoliage.IRosette,
  blade: IModelBlade,
): IModelBladePlace[] {
  admit(count, blade);
  for (const value of [divergence, radius.inner, radius.outer, pitch.inner, pitch.outer])
    if (!Number.isFinite(value)) throw new Error("its rosette turns, spreads or leans by no number");
  return Array.from({ length: count }, (_: unknown, i: number): IModelBladePlace => {
    const share: number = count === 1 ? 0 : i / (count - 1);
    const at = ({ inner, outer }: IAutoMovieModelShapeFoliage.ISpread): number =>
      inner + (outer - inner) * share;
    const turn: number = divergence * i;
    const bearing: number = (turn * Math.PI) / 180;
    return {
      frame: {
        position: {
          x: at(radius) * Math.sin(bearing),
          y: 0,
          z: at(radius) * Math.cos(bearing),
        },
        rotation: MODEL_ORIGIN.rotation,
      },
      turn,
      pitch: at(pitch),
      size: size === undefined ? 1 : at(size),
    };
  });
}

function cover(
  { index, pitch }: IAutoMovieModelShapeFoliage.ICover,
  blade: IModelBlade,
  faces: readonly IAutoMoviePhysicalHullFaces.IFace[],
  draw: () => number,
): IModelBladePlace[] {
  if (!(index > 0 && index < Infinity))
    throw new Error(`its blades cover ${index} of the area they stand on`);
  const corners: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] = [];
  const ends: number[] = [];
  let area: number = 0;
  for (const { loop, normal, offset } of faces) {
    if (offset <= CUT) continue;
    for (let i: number = 2; i < loop.length; ++i) {
      const [a, b, c] = [loop[0]!, loop[i - 1]!, loop[i]!] as const;
      const twice: IAutoMovieVector3 = cross(subtract(b, a), subtract(c, a));
      area += Math.hypot(twice.x, twice.y, twice.z) / 2;
      ends.push(area);
      corners.push([a, b, c, normal]);
    }
  }
  const count: number = Math.round((index * area) / blade.area);
  admit(count, blade);
  let face: number = 0;
  return Array.from({ length: count }, (_: unknown, i: number): IModelBladePlace => {
    const picked: number = ((i + draw()) * area) / count;
    while (face < ends.length - 1 && ends[face]! <= picked) ++face;
    const [a, b, c, normal] = corners[face]!;
    let u: number = draw();
    let v: number = draw();
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const w: number = 1 - u - v;
    const { translation, rotation } = facing(
      {
        x: a.x * u + b.x * v + c.x * w,
        y: a.y * u + b.y * v + c.y * w,
        z: a.z * u + b.z * v + c.z * w,
      },
      normal,
    );
    return {
      frame: { position: translation, rotation },
      turn: 360 * draw(),
      pitch,
      size: 1,
    };
  });
}

/** Refuse a number of blades that is none or too many to draw. */
function admit(count: number, { triangles }: IModelBlade): void {
  if (!Number.isInteger(count) || count < 1)
    throw new Error(`its ${count} blades are no whole number above 0`);
  if (count * triangles > MODEL_PLANT_TRIANGLES)
    throw new Error(
      `its ${count} blades take ${count * triangles} triangles, over ${MODEL_PLANT_TRIANGLES}`,
    );
}

/** Distance from the origin within which a face's plane passes through it, metres. */
const CUT: number = 1e-8;
