import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameFacing,
  IAutoMoviePartFrameTurns,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypePosed } from "../../../templates/mechanisms/AutoMovieArchetypePosed";
import type { AutoMovieModelUnit } from "@automovie/interface";

export type OarColored = "oar" | "blade" | "oarlock";
export type OarDimension =
  | "oarLength"
  | "oarInboard"
  | "loom"
  | "lockBar"
  | "lockShank"
  | "lockRise"
  | "gripLength"
  | "gripDiameter"
  | "bladeLength"
  | "bladeWidth"
  | "bladeThickness"
  | "oarSweep"
  | "oarRest"
  | "oarLower"
  | "oarRaise";

export interface IOarBuild {
  readonly material: AutoMovieArchetypeMatter.Kind;
  readonly lockClosed: boolean;
}

export const OAR_BUILD: Readonly<IOarBuild> = { material: "spruce", lockClosed: false };
export const OAR_COLORS: Readonly<Record<OarColored, string>> = {
  oar: "#b08a55",
  blade: "#c0392b",
  oarlock: "#b5a26a",
};
export const OAR_UNITS: Readonly<Record<OarDimension, AutoMovieModelUnit>> = {
  oarLength: "m",
  oarInboard: "m",
  loom: "m",
  lockBar: "m",
  lockShank: "m",
  lockRise: "m",
  gripLength: "m",
  gripDiameter: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  oarSweep: "degrees",
  oarRest: "degrees",
  oarLower: "degrees",
  oarRaise: "degrees",
};
export const OAR_REFERENCE: Readonly<Record<OarDimension, number>> = {
  oarLength: 2.5,
  oarInboard: 0.7,
  loom: 0.044,
  lockBar: 0.008,
  lockShank: 0.012,
  lockRise: 0.06,
  gripLength: 0.12,
  gripDiameter: 1.25 * AutoMovieArchetypeUnits.INCH,
  bladeLength: 0.75,
  bladeWidth: 0.14,
  bladeThickness: 0.012,
  oarSweep: 70,
  oarRest: 0,
  oarLower: 0,
  oarRaise: 90,
};

export interface IOarPartInput
  extends Readonly<Partial<Record<OarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IOarBuild>>;
  readonly colors?: Readonly<Partial<Record<OarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Facing = IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing, string>;
type Turns = IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameTurns, string>;
type Place = IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing | IAutoMoviePartFrameTurns, string>;

/** One oar in its horned lock with sweep, lift and feather hinges composed via Posed. */
export function declareOarPart(params: IOarPartInput = {}): IAutoMoviePartAssembly {
  const build: IOarBuild = { ...OAR_BUILD, ...params.build };
  const colors: Readonly<Record<OarColored, string>> = { ...OAR_COLORS, ...params.colors };
  const drawings = params.drawings;
  const size = (name: OarDimension): E => params[name] ?? OAR_REFERENCE[name];
  const oarLength = size("oarLength");
  const oarInboard = size("oarInboard");
  const loom = size("loom");
  const lockBar = size("lockBar");
  const lockShank = size("lockShank");
  const lockRise = size("lockRise");
  const gripLength = size("gripLength");
  const gripDiameter = size("gripDiameter");
  const bladeLength = size("bladeLength");
  const bladeWidth = size("bladeWidth");
  const bladeThickness = size("bladeThickness");
  const oarSweep = size("oarSweep");
  const oarRest = size("oarRest");
  const oarLower = size("oarLower");
  const oarRaise = size("oarRaise");

  const cosRest = AutoMovieArchetypeMeasure.cos(oarRest);
  const sinRest = AutoMovieArchetypeMeasure.sin(oarRest);
  const downRest = AutoMovieArchetypeMeasure.product([-1, sinRest]);
  const direction = (): readonly [E, E, E] => [cosRest, downRest, 0];
  const along = (distance: E): readonly [E, E, E] => [
    AutoMovieArchetypeMeasure.product([distance, cosRest]),
    AutoMovieArchetypeMeasure.product([-1, distance, sinRest]),
    0,
  ];
  const facing = (
    xyz: readonly [E, E, E],
    out: readonly [E, E, E],
    alongSide: readonly [E, E, E],
  ): Facing => ({ type: "facing", xyz, out, along: alongSide });
  const turns = (): Turns => ({ type: "turns", xyz: [0, 0, 0], turns: [] });

  const outboard = AutoMovieArchetypeMeasure.difference(oarLength, oarInboard);
  const root = AutoMovieArchetypeMeasure.difference(outboard, bladeLength);
  const handleEnd = AutoMovieArchetypeMeasure.product([-1, oarInboard]);
  const gripEnd = AutoMovieArchetypeMeasure.difference(gripLength, oarInboard);
  const gripCenter = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, gripLength]), oarInboard);
  const loomLength = AutoMovieArchetypeMeasure.difference(root, gripEnd);
  const bladeCenter = AutoMovieArchetypeMeasure.sum([root, AutoMovieArchetypeMeasure.product([0.5, bladeLength])]);
  const around = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, loom]), lockBar]);
  const under = AutoMovieArchetypeMeasure.product([-1, around]);
  const fork = (up: 1 | -1, fore: 1 | -1): readonly [E, E, E] => [
    0,
    AutoMovieArchetypeMeasure.product([up, around]),
    AutoMovieArchetypeMeasure.product([fore, around]),
  ];

  const oarMatter = (color: string): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.weighed(build.material),
    color,
  });
  const steel: AutoMovieArchetypeMatter.Matter = {
    ...AutoMovieArchetypeMatter.weighed("steel"),
    color: colors.oarlock,
  };
  const place = (part: IAutoMoviePartLeaf, at?: Place) => ({
    part,
    demand: { mount: "base" },
    ...(at === undefined ? {} : { place: at }),
  });
  const drawn = (name: string): { readonly drawing?: IAutoMoviePartLeaf["drawing"] } => {
    const drawing = drawings?.[name];
    return drawing === undefined ? {} : { drawing };
  };

  const oarPlace = (distance: E): Facing => facing(along(distance), direction(), [0, 0, 1]);
  const bladePoint = along(bladeCenter);
  const bladePlace: Facing = facing(
    [bladePoint[0], bladePoint[1], AutoMovieArchetypeMeasure.product([-0.5, bladeThickness])],
    [0, 0, 1],
    [cosRest, downRest, 0],
  );
  const gripFrame = facing(along(gripCenter), [0, 0, 1], direction());
  const tipFrame = facing(along(outboard), direction(), [0, 0, 1]);
  const bar = (name: string, from: readonly [E, E, E], to: readonly [E, E, E], radius: E): IAutoMoviePartLeaf =>
    AutoMovieArchetypeBar.between({ from, to, radius, matter: steel, ...drawn(name) });

  return AutoMovieArchetypePosed.part({
    base: "base",
    bodies: {
      base: { members: {} },
      sweep: {
        members: {
          shank: place(bar("shank", [0, AutoMovieArchetypeMeasure.product([-1, lockRise]), 0], [0, under, 0], AutoMovieArchetypeMeasure.product([0.5, lockShank]))),
          saddle: place(bar("saddle", fork(-1, -1), fork(-1, 1), AutoMovieArchetypeMeasure.product([0.5, lockBar]))),
          aftHorn: place(bar("aftHorn", fork(-1, -1), fork(1, -1), AutoMovieArchetypeMeasure.product([0.5, lockBar]))),
          foreHorn: place(bar("foreHorn", fork(-1, 1), fork(1, 1), AutoMovieArchetypeMeasure.product([0.5, lockBar]))),
          ...(build.lockClosed
            ? { keeper: place(bar("keeper", fork(1, -1), fork(1, 1), AutoMovieArchetypeMeasure.product([0.5, lockBar]))) }
            : {}),
        },
      },
      dip: {
        members: {
          loom: place(
            AutoMovieArchetypeBar.straight({
              length: loomLength,
              radius: AutoMovieArchetypeMeasure.product([0.5, loom]),
              matter: oarMatter(colors.oar),
              ...drawn("loom"),
            }),
            oarPlace(gripEnd),
          ),
          handle: place(
            AutoMovieArchetypeTurned.solid({
              stations: [
                { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]) },
                { y: gripLength, radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]) },
              ],
              matter: oarMatter(colors.oar),
              ...drawn("handle"),
            }),
            oarPlace(handleEnd),
          ),
        },
        ports: { grip: { frame: gripFrame, accepts: "both" } },
        sites: {
          grip: AutoMovieArchetypeContact.of({
            frame: gripFrame,
            shape: { type: "grip", length: gripLength, radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]) },
          }),
        },
      },
      feather: {
        members: {
          blade: place(
            AutoMovieArchetypePlate.part({
              outline: AutoMovieArchetypeOutline.rectangle({ width: bladeLength, height: bladeWidth }),
              thickness: bladeThickness,
              matter: oarMatter(colors.blade),
              ...drawn("blade"),
            }),
            bladePlace,
          ),
        },
        ports: { tip: { frame: tipFrame, accepts: "both" } },
        sites: {
          tip: AutoMovieArchetypeContact.of({
            frame: tipFrame,
            shape: { type: "pad", width: bladeThickness, depth: bladeWidth },
          }),
        },
      },
    },
    joints: {
      sweep: {
        on: "base",
        moves: "sweep",
        axis: turns(),
        joint: { type: "hinge", range: [AutoMovieArchetypeMeasure.product([-1, oarSweep]), oarSweep] },
      },
      dip: {
        on: "sweep",
        moves: "dip",
        axis: facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
        joint: { type: "hinge", range: [AutoMovieArchetypeMeasure.product([-1, oarLower]), oarRaise] },
      },
      feather: {
        on: "dip",
        moves: "feather",
        axis: facing([0, 0, 0], direction(), [0, 0, 1]),
        joint: { type: "hinge", range: [0, 90] },
      },
    },
    publish: {
      ports: {
        grip: AutoMovieArchetypePart.ref("dip", "grip"),
        tip: AutoMovieArchetypePart.ref("feather", "tip"),
      },
      sites: {
        grip: AutoMovieArchetypePart.ref("dip", "grip"),
        tip: AutoMovieArchetypePart.ref("feather", "tip"),
      },
    },
  });
}
