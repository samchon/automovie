import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a wheeled stage carriage with rolling wheels, elevating cradle and places. */
export function declareStageCarriagePart(input: {
  readonly track: Measure;
  readonly axleRadius: Measure;
  readonly chassisWidth: Measure;
  readonly chassisHeight: Measure;
  readonly chassisLength: Measure;
  readonly cradleHeight: Measure;
  readonly cradleLength: Measure;
  readonly cradleKg?: Measure;
  readonly elevationRange: readonly [Measure, Measure];
  readonly wheelRadius: Measure;
  readonly wheelWidth: Measure;
  readonly leftWheel: IAutoMovieModelDeclaration.IExpression<string> | unknown;
  readonly rightWheel: IAutoMovieModelDeclaration.IExpression<string> | unknown;
  readonly kg?: Measure;
  readonly [key: string]: unknown;
}): IAutoMoviePartAssembly {
  const halfTrack = AutoMovieArchetypeMeasure.product([0.5, input.track]);
  const parts: Record<string, Part> = {
    chassis: {
      shape: { type: "box", width: input.chassisWidth, height: input.chassisHeight, depth: input.chassisLength },
      at: [0, input.wheelRadius, 0],
      material: "wood", color: "#6b5a3e", weight: { type: "allocated" },
    },
    cradle: {
      shape: { type: "box", width: input.chassisWidth, height: input.cradleHeight, depth: input.cradleLength },
      at: [0, AutoMovieArchetypeMeasure.sum([input.wheelRadius, AutoMovieArchetypeMeasure.product([0.5, input.chassisHeight])]), 0],
      material: "steel", color: "#55595f", weight: { type: "allocated" },
      motion: { type: "hinge", range: input.elevationRange, control: "elevation" },
    },
  };
  for (const [name, sign, control] of [["leftWheel", 1, "leftSpin"], ["rightWheel", -1, "rightSpin"]] as const) {
    parts[name] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: input.wheelRadius, inner: input.axleRadius },
          { y: input.wheelWidth, outer: input.wheelRadius, inner: input.axleRadius },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [
          AutoMovieArchetypeMeasure.product([sign, halfTrack]),
          input.wheelRadius,
          AutoMovieArchetypeMeasure.product([-0.5, input.wheelWidth]),
        ],
        [{ axis: "z", degrees: 90 }],
      ),
      material: "wood", color: "#6b5a3e", weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control },
    };
  }
  return buildAssembly({
    parts,
    sites: {
      elevatingGrip: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([input.wheelRadius, input.chassisHeight]), AutoMovieArchetypeMeasure.product([-0.5, input.cradleLength])], []),
      }),
      leftRim: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([halfTrack, AutoMovieArchetypeMeasure.sum([input.wheelRadius, AutoMovieArchetypeMeasure.product([0.93, input.wheelRadius])]), 0], []),
      }),
      rightRim: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, halfTrack]), AutoMovieArchetypeMeasure.sum([input.wheelRadius, AutoMovieArchetypeMeasure.product([0.93, input.wheelRadius])]), 0], []),
      }),
      trailGrip: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, input.wheelRadius, AutoMovieArchetypeMeasure.product([-0.5, input.chassisLength])], []),
      }),
    },
    ports: {
      propMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([input.wheelRadius, input.chassisHeight]), 0], []),
        accepts: "base",
      },
    },
    totalKg: input.kg ?? 200,
  });
}
