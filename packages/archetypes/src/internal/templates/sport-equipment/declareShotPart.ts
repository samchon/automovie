import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a shot as one ball resting on the floor with fill-plug finish, grip and top sites. */
export function declareShotPart(input: {
  readonly kind?: "men" | "women";
  readonly diameter?: Measure;
  readonly massKg?: Measure;
  readonly material?: string;
  readonly color?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "men";
  const diameter = input.diameter ?? (kind === "men" ? 0.12 : 0.1025);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const massKg = input.massKg ?? (kind === "men" ? 7.26 : 4);
  const ball = AutoMovieArchetypeTurned.ball({
    matter: AutoMovieArchetypeMatter.measured({
      material: input.material ?? "iron",
      color: input.color ?? "#4a4d52",
      kg: massKg,
    }),
    radius,
    by: "bottom",
    drawing: input.drawing ?? SPORT_DRAWINGS.shot,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.turns([0, radius, 0], []),
    length: diameter,
    radius,
  });
  const top = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, diameter, 0], []),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      grip: AutoMovieArchetypeLocalFrame.port(grip.frame, "support"),
      top: AutoMovieArchetypeLocalFrame.port(top.frame, "support"),
    },
    { grip, top },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      ball: AutoMovieArchetypePart.use(ball),
    },
    joins: {
      ball: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", "mount"),
        AutoMovieArchetypePart.ref("ball", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
    },
  });
}
