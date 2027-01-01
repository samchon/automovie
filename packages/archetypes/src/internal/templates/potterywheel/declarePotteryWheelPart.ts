import { POTTERY_WHEEL_REFERENCE } from "./POTTERY_WHEEL_REFERENCE";
import { POTTERY_WHEEL_COLORS } from "./POTTERY_WHEEL_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFormMorph } from "../../../primitives/media/AutoMovieArchetypeFormMorph";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypePotteryWheel } from "../../../templates/props/AutoMovieArchetypePotteryWheel";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const WET_CLAY_KG_PER_M3: number = 1800;

/** A potter's wheel standing on the origin with endless `head` hinge and `raise` clay wall morph. */
export function declarePotteryWheelPart(
  params: AutoMovieArchetypePotteryWheel.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypePotteryWheel.REFERENCE = POTTERY_WHEEL_REFERENCE;
  const colors: typeof AutoMovieArchetypePotteryWheel.COLORS = POTTERY_WHEEL_COLORS;
  const height: Measure = params.height ?? reference.height;
  const headDiameter: Measure = params.head ?? reference.head;
  const headThickness: Measure = params.headThickness ?? reference.headThickness;
  const columnDiameter: Measure = params.column ?? reference.column;
  const clayRadius: Measure = params.clay ?? reference.clay;
  const floorThickness: Measure = params.floor ?? reference.floor;
  const wallThick: Measure = params.wall ?? reference.wall;
  const start: Measure = params.start ?? reference.start;
  const rise: Measure = params.rise ?? reference.rise;
  const mark: Measure = params.mark ?? reference.mark;
  const palette = { ...colors, ...params.colors };
  const authored: boolean =
    params.height !== undefined ||
    params.head !== undefined ||
    params.headThickness !== undefined ||
    params.column !== undefined ||
    params.clay !== undefined ||
    params.floor !== undefined ||
    params.wall !== undefined ||
    params.start !== undefined ||
    params.rise !== undefined ||
    params.mark !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);

  const standHeight: Measure = AutoMovieArchetypeMeasure.difference(height, headThickness);
  const rising: Measure = AutoMovieArchetypeMeasure.difference(start, floorThickness);
  const drawn: Measure = AutoMovieArchetypeMeasure.sum([rising, rise]);
  const bore: Measure = AutoMovieArchetypeMeasure.difference(clayRadius, wallThick);
  const thinBore: Measure = AutoMovieArchetypeMeasure.difference(
    clayRadius,
    AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([wallThick, rising]), drawn),
  );
  const headRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, headDiameter]);
  const columnRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, columnDiameter]);
  const steelWeight = allocated
    ? AutoMovieArchetypeMatter.shared("steel")
    : AutoMovieArchetypeMatter.weighed("steel");
  const clayWeight: IAutoMoviePartLeaf["element"]["weight"] = allocated
    ? { type: "allocated" }
    : { type: "density", kgPerM3: WET_CLAY_KG_PER_M3 };

  const stand: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: { ...steelWeight, color: palette.stand },
    stations: [
      { y: 0, radius: columnRadius },
      { y: standHeight, radius: columnRadius },
    ],
  });

  const headLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: { ...steelWeight, color: palette.head },
      stations: [
        { y: 0, radius: headRadius },
        { y: headThickness, radius: headRadius },
      ],
    }),
    sites: {
      top: AutoMovieArchetypeContact.round({
        frame: { type: "turns", xyz: [0, headThickness, 0], turns: [] },
        radius: headRadius,
        material: "steel",
      }),
      mark: {
        frame: { type: "facing", xyz: [0, headThickness, mark], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "steel",
      },
    },
  };

  const lump: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material: "ceramic", color: palette.clay, weight: clayWeight },
    stations: [
      { y: 0, radius: clayRadius },
      { y: floorThickness, radius: clayRadius },
    ],
  });

  const wallBase: Omit<IAutoMoviePartLeaf, "type" | "form"> = {
    ...AutoMovieArchetypeTurned.solid({
      matter: { material: "ceramic", color: palette.clay, weight: clayWeight },
      stations: [
        { y: 0, radius: clayRadius, bore },
        { y: rising, radius: clayRadius, bore },
      ],
    }),
    sites: {
      outside: {
        frame: { type: "facing", xyz: [0, rising, clayRadius], out: [0, 0, 1], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "ceramic",
      },
      inside: {
        frame: { type: "facing", xyz: [0, rising, bore], out: [0, 0, -1], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "ceramic",
      },
    },
  };

  const wallMorph: IAutoMoviePartLeaf = AutoMovieArchetypeFormMorph.part({
    part: wallBase,
    control: "raise",
    rows: [
      { at: 0 },
      {
        at: typeof rise === "number" ? rise : 1,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: clayRadius, inner: thinBore },
            { y: drawn, outer: clayRadius, inner: thinBore },
          ],
        },
        sites: {
          outside: [0, drawn, clayRadius],
          inside: [0, drawn, thinBore],
        },
      },
    ],
  });

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    headMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, standHeight, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });

  const headWithClay: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "head",
    uses: {
      head: AutoMovieArchetypePart.use(headLeaf),
      lump: AutoMovieArchetypePart.use(lump),
      wall: AutoMovieArchetypePart.use(wallMorph),
    },
    joins: {
      lump: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("head", "top"),
        AutoMovieArchetypePart.ref("lump", "base"),
      ),
      wall: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("lump", "top"),
        AutoMovieArchetypePart.ref("wall", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("head", "base") },
    controls: { raise: AutoMovieArchetypePart.ref("wall", "raise") },
    sites: {
      head: AutoMovieArchetypePart.ref("head", "top"),
      mark: AutoMovieArchetypePart.ref("head", "mark"),
      outside: AutoMovieArchetypePart.ref("wall", "outside"),
      inside: AutoMovieArchetypePart.ref("wall", "inside"),
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      stand: AutoMovieArchetypePart.use(stand),
      wheel: AutoMovieArchetypePart.use(headWithClay),
    },
    joins: {
      stand: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("stand", "base"),
      ),
      head: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("rig", "headMount"),
        AutoMovieArchetypePart.ref("wheel", "base"),
        "endless",
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: {
      head: { joint: "head" },
      raise: AutoMovieArchetypePart.ref("wheel", "raise"),
    },
    sites: {
      head: AutoMovieArchetypePart.ref("wheel", "head"),
      mark: AutoMovieArchetypePart.ref("wheel", "mark"),
      outside: AutoMovieArchetypePart.ref("wheel", "outside"),
      inside: AutoMovieArchetypePart.ref("wheel", "inside"),
    },
  });
}
