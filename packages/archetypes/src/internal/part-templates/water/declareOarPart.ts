import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameFacing,
  IAutoMoviePartFrameTurns,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypePosed } from "../../../templates/mechanisms/AutoMovieArchetypePosed";
import type { IOarBuild } from "../../watercraft-geometry/IOarBuild";
import { OAR_BUILD } from "../../watercraft-geometry/OAR_BUILD";
import { OAR_COLORS } from "../../watercraft-geometry/OAR_COLORS";
import { OAR_REFERENCE } from "../../watercraft-geometry/OAR_REFERENCE";
import type { OarColored } from "../../watercraft-geometry/OarColored";
import type { OarPartDimension } from "../../watercraft-geometry/OarPartDimension";
import type { IOarPartInput } from "./IOarPartInput";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Facing = IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing, string>;
type Turns = IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameTurns, string>;
type Place = IAutoMovieModelDeclaration.IBind<
  IAutoMoviePartFrameFacing | IAutoMoviePartFrameTurns,
  string
>;

/** One oar in its horned lock, with sweep, lift and feather hinges. */
export function declareOarPart(params: IOarPartInput = {}): IAutoMoviePartAssembly {
  const build: IOarBuild = { ...OAR_BUILD, ...params.build };
  const colors: Readonly<Record<OarColored, string>> = { ...OAR_COLORS, ...params.colors };
  const drawings = params.drawings;
  const size = (name: OarPartDimension): E => params[name] ?? OAR_REFERENCE[name];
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

  const cosRest: E = { function: "cos", of: oarRest };
  const sinRest: E = { function: "sin", of: oarRest };
  const downRest: E = AutoMovieArchetypeMeasure.product([-1, sinRest]);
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

  const oarMatter = (color: string): AutoMovieArchetypeMatter.Matter => ({ ...AutoMovieArchetypeMatter.weighed(build.material), color });
  const steel: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.weighed("steel"), color: colors.oarlock };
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
  const bar = (
    name: string,
    from: readonly [E, E, E],
    to: readonly [E, E, E],
    radius: E,
  ): IAutoMoviePartLeaf => AutoMovieArchetypeBar.between({
    from,
    to,
    radius,
    matter: steel,
    ...drawn(name),
  });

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
            shape: {
              type: "grip",
              length: gripLength,
              radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]),
            },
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
        joint: {
          type: "hinge",
          range: [AutoMovieArchetypeMeasure.product([-1, oarSweep]), oarSweep],
        },
      },
      dip: {
        on: "sweep",
        moves: "dip",
        axis: facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
        joint: {
          type: "hinge",
          range: [AutoMovieArchetypeMeasure.product([-1, oarLower]), oarRaise],
        },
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
