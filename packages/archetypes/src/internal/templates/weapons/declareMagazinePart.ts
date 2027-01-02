import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a detachable box magazine with optional curve, feed lips, follower drop and tapered top round. */
export function declareMagazinePart(input: {
  readonly kind?: "pistol" | "rifle";
  readonly loaded?: boolean;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly wall?: Measure;
  readonly basePlate?: Measure;
  readonly curve?: Measure;
  readonly upperCurve?: Measure;
  readonly lip?: Measure;
  readonly lipLength?: Measure;
  readonly front?: Measure;
  readonly follower?: Measure;
  readonly followerDrop?: Measure;
  readonly roundDiameter?: Measure;
  readonly roundLength?: Measure;
  readonly noseLength?: Measure;
  readonly tipDiameter?: Measure;
  readonly rounds?: Measure;
  readonly kg?: Measure;
  readonly build?: Readonly<Partial<{
    readonly wall: Measure;
    readonly basePlate: Measure;
    readonly lip: Measure;
    readonly lipLength: Measure;
    readonly follower: Measure;
    readonly followerDrop: Measure;
    readonly nose: Readonly<{ readonly along: Measure; readonly closed: Measure }>;
  }>>;
  readonly colors?: Readonly<Partial<Record<"shell" | "follower" | "round", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "pistol";
  const defaults = kind === "rifle"
    ? { length: 0.1905, width: 0.022098, depth: 0.06604, mass: 0.1438, roundDiameter: 0.00762, roundLength: 0.045, noseLength: 0.015 }
    : { length: 0.12555, width: 0.0285, depth: 0.04188, mass: 0.0397, roundDiameter: 0.0098, roundLength: 0.029, noseLength: 0.01 };
  const build = input.build;
  const length = input.length ?? defaults.length;
  const width = input.width ?? defaults.width;
  const depth = input.depth ?? defaults.depth;
  const wall = input.wall ?? build?.wall ?? 0.0015;
  const basePlate = input.basePlate ?? build?.basePlate ?? 0.005;
  const lip = input.lip ?? build?.lip ?? 0.002;
  const lipLength = input.lipLength ?? build?.lipLength ?? 0.018;
  const curve = input.curve ?? 0;
  const upperCurve = input.upperCurve ?? curve;
  const front = input.front ?? 0;
  const followerHeight = input.follower ?? build?.follower ?? 0.012;
  const followerDrop = input.followerDrop ?? build?.followerDrop ?? 0;
  const colors = {
    shell: input.colors?.shell ?? "#3f4246",
    follower: input.colors?.follower ?? "#55595f",
    round: input.colors?.round ?? "#b08d57",
  };
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const twiceWall = AutoMovieArchetypeMeasure.product([2, wall]);
  const innerWidth = AutoMovieArchetypeMeasure.difference(width, twiceWall);
  const innerDepth = AutoMovieArchetypeMeasure.difference(depth, twiceWall);
  const followerY = AutoMovieArchetypeMeasure.difference(length, followerDrop);
  const lowerLength = AutoMovieArchetypeMeasure.product([0.6, length]);
  const upperLength = AutoMovieArchetypeMeasure.product([0.4, length]);
  const parts: Record<string, Part> = {
    shell: {
      shape: { type: "box", width, height: lowerLength, depth },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, lowerLength]), front], [{ axis: "x", degrees: curve }]),
      material: "plastic", color: colors.shell, hollow: wall, weight: { type: "allocated" },
    },
    upperShell: {
      shape: { type: "box", width, height: upperLength, depth },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.sum([lowerLength, AutoMovieArchetypeMeasure.product([0.5, upperLength])]), front],
        [{ axis: "x", degrees: upperCurve }],
      ),
      material: "plastic", color: colors.shell, hollow: wall, weight: { type: "allocated" },
    },
    leftLip: {
      shape: { type: "box", width: lip, height: wall, depth: lipLength },
      at: [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, lip)]), length, front],
      material: "steel", color: colors.shell, weight: { type: "allocated" },
    },
    rightLip: {
      shape: { type: "box", width: lip, height: wall, depth: lipLength },
      at: [AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.difference(width, lip)]), length, front],
      material: "steel", color: colors.shell, weight: { type: "allocated" },
    },
    basePlate: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.sum([width, 0.004]), height: basePlate, depth: AutoMovieArchetypeMeasure.sum([depth, 0.004]) },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, basePlate]), front],
      material: "steel", color: colors.shell, weight: { type: "allocated" },
    },
    follower: {
      shape: { type: "box", width: innerWidth, height: followerHeight, depth: innerDepth },
      at: [0, AutoMovieArchetypeMeasure.difference(followerY, followerHeight), front],
      material: "plastic", color: colors.follower, weight: { type: "allocated" },
      motion: { type: "slide", range: [AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.difference(length, basePlate)]), 0], control: "follower" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    feed: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, length, front], []),
      width: innerWidth,
      depth,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfLength, front], [-1, 0, 0], [0, 1, 0]),
      length: AutoMovieArchetypeMeasure.difference(length, basePlate),
      radius: AutoMovieArchetypeMeasure.product([0.5, width]),
    }),
    rest: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, front], [0, -1, 0], [1, 0, 0]),
    }),
    follower: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, followerY, front], []),
      width: innerWidth,
      depth: innerDepth,
    }),
    column: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, followerY, AutoMovieArchetypeMeasure.sum([front, AutoMovieArchetypeMeasure.product([-0.5, innerDepth])])], []),
    }),
  };
  if (input.loaded === true) {
    const roundDiameter = input.roundDiameter ?? defaults.roundDiameter;
    const roundLength = input.roundLength ?? defaults.roundLength;
    const noseAlong = build?.nose?.along ?? 0.5;
    const noseClosed = build?.nose?.closed ?? 0.5;
    const noseLength = input.noseLength ?? defaults.noseLength;
    const tipDiameter = input.tipDiameter ?? AutoMovieArchetypeMeasure.product([noseClosed, roundDiameter]);
    const noseSpan = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.product([2, noseAlong]), noseLength]);
    const bodyLen = AutoMovieArchetypeMeasure.difference(roundLength, noseSpan);
    parts.round = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, roundDiameter]) },
          { y: bodyLen, outer: AutoMovieArchetypeMeasure.product([0.5, roundDiameter]) },
          { y: roundLength, outer: AutoMovieArchetypeMeasure.product([0.5, tipDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(followerY, roundDiameter), front], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.round, weight: { type: "drawing" },
    };
  }
  const empty = input.kg ?? defaults.mass;
  const totalKg = input.loaded === true
    ? AutoMovieArchetypeMeasure.sum([empty, input.rounds ?? (kind === "rifle" ? 0.357 : 0.237)])
    : empty;
  return buildAssembly({
    parts,
    sites,
    totalKg,
  });
}
