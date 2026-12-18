import type {
  IAutoMovieModelShapeFoliage,
  IAutoMovieMotionBranch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSeed } from "../../counter-random/deriveSeed";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { reuseModelForm } from "../reuseModelForm";
import type { IModelBlade } from "./IModelBlade";
import type { IModelBladeStance } from "./IModelBladeStance";
import { prepareModelBlade } from "./prepareModelBlade";
import { prepareModelDraw } from "./prepareModelDraw";
import type { IModelShadedBlade } from "./IModelShadedBlade";
import { shadeModelBlades } from "./shadeModelBlades";
import type { IModelBladePlace } from "./IModelBladePlace";
import type { IModelBladePlaces } from "./IModelBladePlaces";
import { standModelBlades } from "./standModelBlades";

/**
 * Builds a `foliage`: every blade of {@link standModelBlades}, varied by its own
 * draws and written into one mesh, with the light of {@link shadeModelBlades} in
 * its colours.
 *
 * Length, curl and bearing vary by blade as in `GrassTuftFactory.create_asset` of
 * Infinigen `3a33ea7191` (`src/infinigen/assets/objects/grassland/grass_tuft.py`),
 * and tone as the instance colours of ez-tree `dcf309bd86` (`src/app/grass.js`).
 */
export const MODEL_FOLIAGE_SERVICE: IModelLaidService<IAutoMovieModelShapeFoliage> = {
  reads: ({ place }: IAutoMovieModelShapeFoliage): IModelLaidService.IReads =>
    place.type === "rosette" ? { anchors: [place.at] } : { parts: [place.part] },
  lay: (
    context: IModelContext,
    member: IModelMember,
    shape: IAutoMovieModelShapeFoliage,
  ): IModelLaidService.ILaid => {
    const { vary = {}, shade } = shape;
    for (const [name, value] of Object.entries(vary))
      if (!(value >= 0 && value < Infinity))
        throw new Error(`its ${name} varies by ${value}`);
    if ((vary.size ?? 0) >= 1 || (vary.tone ?? 0) > 1)
      throw new Error("its size or tone varies by all of it");
    const blade: IModelBlade = prepareModelBlade(shape.blade);
    // The leading 52 bits of the part's hash, which a number holds exactly.
    const part: number = Number.parseInt(
      deriveSeed("model-foliage", member.id).slice(0, 13),
      16,
    );
    const { frame, places, scale }: IModelBladePlaces = standModelBlades(context, shape.place, blade, [
      shape.seed,
      part,
      PLACES,
    ]);
    return {
      form: reuseModelForm(
        context,
        "foliage",
        {
          shape,
          part: member.id,
          places,
          scale,
          frame: shade === undefined ? null : frame,
        },
        () => {
          const tones: number[] = [];
          const stances: IModelBladeStance[] = places.map(
            (place: IModelBladePlace, i: number): IModelBladeStance => {
              const draw: () => number = prepareModelDraw(shape.seed, part, BLADES, i);
              const off = (most: number = 0): number => most * (2 * draw() - 1);
              const size: number = place.size * (1 + off(vary.size));
              const bend: number = shape.blade.bend + off(vary.bend);
              const pitch: number = place.pitch + off(vary.pitch);
              const turn: number = place.turn + off(vary.turn);
              tones.push(1 - (vary.tone ?? 0) * draw());
              return { position: place.frame.position, rotation: stand(place.frame, turn, pitch), size, bend };
            },
          );
          const light: number[] | null =
            shade === undefined
              ? null
              : shadeModelBlades(middles(stances, frame, shape.blade.length, blade.area), shade.cell);
          const mesh = {
            positions: [] as number[],
            normals: [] as number[],
            uvs: [] as number[],
            indices: [] as number[],
            skin: null,
          };
          const colors: number[] = [];
          stances.forEach((stance: IModelBladeStance, i: number): void => {
            blade.write(mesh, stance);
            const tone: number = tones[i]! * (light === null ? 1 : light[i]!);
            for (let k: number = 0; k < 3 * blade.vertices; ++k) colors.push(tone);
          });
          return {
            solids: [],
            drawn: {
              type: "mesh",
              mesh: light === null && vary.tone === undefined ? mesh : { ...mesh, colors },
            },
            surface: null,
            nested: null,
            ...(shape.stem === undefined ? {} : { stem: beam(shape.stem, blade.area * scale * scale) }),
          };
        },
      ),
      frame,
    };
  },
};

/**
 * The beam a blade turns on: its declared stem, carrying the blade's area.
 *
 * @throws {Error} If a measure or the material is out of its range.
 */
function beam(
  stem: IAutoMovieModelShapeFoliage.IStem,
  leaves: number,
): IAutoMovieMotionBranch {
  const { tip = stem.radius } = stem;
  for (const [name, value] of Object.entries({ ...stem, tip }))
    if (!(value > 0 && value < Infinity))
      throw new Error(`its stem's ${name} is ${value}, not a positive measure`);
  if (!(stem.damping < 1))
    throw new Error(`its stem's damping is ${stem.damping}, not under 1`);
  return { ...stem, tip, leaves };
}

/** Lean a blade off its frame's `+Y` with its upper face to it. */
function stand(
  { rotation }: IAutoMovieRigidTransform,
  turn: number,
  pitch: number,
): IAutoMovieQuaternion {
  return multiply(
    multiply(rotation, axisAngle(Y, turn)),
    multiply(axisAngle({ x: 1, y: 0, z: 0 }, pitch), axisAngle(Y, 180)),
  );
}

/** The middle of every blade's midrib before it bends, in the model. */
function middles(
  stances: readonly IModelBladeStance[],
  frame: IAutoMovieRigidTransform,
  length: number,
  area: number,
): IModelShadedBlade[] {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(frame);
  return stances.map(({ position, rotation, size }: IModelBladeStance): IModelShadedBlade => {
    const { x, y, z }: IAutoMovieVector3 = rotateVector(rotation, {
      x: 0,
      y: (length * size) / 2,
      z: 0,
    });
    return {
      middle: place({ x: position.x + x, y: position.y + y, z: position.z + z }),
      area: area * size * size,
    };
  });
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Separates the draws of where blades stand from those of each blade. */
const PLACES: number = 0;
const BLADES: number = 1;
