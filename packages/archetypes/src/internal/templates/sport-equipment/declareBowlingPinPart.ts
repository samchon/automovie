import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a ten-pin bowling pin as a turned wooden body with two coloured neck bands. */
export function declareBowlingPinPart(input: {
  readonly height?: M;
  readonly baseDiameter?: M;
  readonly bellyDiameter?: M;
  readonly bellyHeight?: M;
  readonly neckDiameter?: M;
  readonly neckHeight?: M;
  readonly headDiameter?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"body" | "bands", string>>>;
} = {}): IAutoMoviePartAssembly {
  const height = input.height ?? 15 * AutoMovieArchetypeUnits.INCH;
  const baseDiameter = input.baseDiameter ?? 2.031 * AutoMovieArchetypeUnits.INCH;
  const bellyDiameter = input.bellyDiameter ?? 4.766 * AutoMovieArchetypeUnits.INCH;
  const bellyHeight = input.bellyHeight ?? 4.5 * AutoMovieArchetypeUnits.INCH;
  const neckDiameter = input.neckDiameter ?? 1.797 * AutoMovieArchetypeUnits.INCH;
  const neckHeight = input.neckHeight ?? 10 * AutoMovieArchetypeUnits.INCH;
  const headDiameter = input.headDiameter ?? 2 * 1.273 * AutoMovieArchetypeUnits.INCH;
  const massKg = input.massKg ?? 56 * AutoMovieArchetypeUnits.OUNCE;
  const colors = { body: "#f7f2e9", bands: "#b12731", ...input.colors };
  const baseRadius = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const bellyRadius = AutoMovieArchetypeMeasure.product([0.5, bellyDiameter]);
  const neckRadius = AutoMovieArchetypeMeasure.product([0.5, neckDiameter]);
  const headRadius = AutoMovieArchetypeMeasure.product([0.5, headDiameter]);
  const material = input.material ?? "wood";
  const body = AutoMovieArchetypeTurned.solid({
    matter: { material, color: colors.body, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: baseRadius },
      { y: bellyHeight, radius: bellyRadius },
      { y: neckHeight, radius: neckRadius },
      { y: height, radius: headRadius },
    ],
  });
  const lowerY = AutoMovieArchetypeMeasure.product([0.78, neckHeight]);
  const upperY = AutoMovieArchetypeMeasure.product([0.9, neckHeight]);
  const bandWidth = 0.012;
  const band = () => AutoMovieArchetypeTurned.solid({
    matter: { material, color: colors.bands, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: neckRadius },
      { y: bandWidth, radius: neckRadius },
    ],
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, bellyHeight, 0], [0, 0, -1], [0, 1, 0]),
    length: AutoMovieArchetypeMeasure.difference(neckHeight, bellyHeight),
    radius: bellyRadius,
  });
  const rest = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    radius: baseRadius,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bodyMount: { frame: identity, accepts: "base" },
    lowerMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, lowerY, 0], []), accepts: "base" },
    upperMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, upperY, 0], []), accepts: "base" },
    grip: { frame: grip.frame, accepts: "support" },
    rest: { frame: rest.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip, rest });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      body: AutoMovieArchetypePart.use(body),
      lowerBand: AutoMovieArchetypePart.use(band()),
      upperBand: AutoMovieArchetypePart.use(band()),
    },
    joins: {
      body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bodyMount"), AutoMovieArchetypePart.ref("body", "base")),
      lowerBand: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "lowerMount"), AutoMovieArchetypePart.ref("lowerBand", "base")),
      upperBand: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "upperMount"), AutoMovieArchetypePart.ref("upperBand", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      rest: AutoMovieArchetypePart.ref("frame", "rest"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      rest: AutoMovieArchetypePart.ref("frame", "rest"),
    },
    totalKg: massKg,
  });
}

