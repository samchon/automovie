import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

/** Declare the relay baton as one hollow turned tube with explicit hand and end sites. */
export function declareRelayBatonPart(input: {
  readonly length?: IAutoMovieModelDeclaration.IExpression<string>;
  readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
  readonly wall?: IAutoMovieModelDeclaration.IExpression<string>;
  readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
  readonly material?: string;
  readonly color?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.3;
  const diameter = input.diameter ?? 0.04;
  const wall = input.wall ?? 0.0015;
  const massKg = input.massKg ?? 0.05;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const bore = AutoMovieArchetypeMeasure.difference(radius, wall);
  const tube = AutoMovieArchetypeTurned.solid({
    matter: AutoMovieArchetypeMatter.measured({
      material: input.material ?? "aluminium",
      color: input.color ?? "#d4a017",
      kg: massKg,
    }),
    stations: [
      { y: 0, radius, bore },
      { y: length, radius, bore },
    ],
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.product([0.5, length]), 0],
      [0, 0, -1],
      [0, 1, 0],
    ),
    length,
    radius,
  });
  const front = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
  });
  const back = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      mount: { frame: identity, accepts: "base" },
      grip: { frame: grip.frame, accepts: "support" },
      front: { frame: front.frame, accepts: "support" },
      back: { frame: back.frame, accepts: "support" },
      frontTip: { frame: front.frame, accepts: "support" },
      backTip: { frame: back.frame, accepts: "support" },
    },
    { grip, front, back, frontTip: front, backTip: back },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      tube: AutoMovieArchetypePart.use(tube),
    },
    joins: {
      tube: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", "mount"),
        AutoMovieArchetypePart.ref("tube", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      front: AutoMovieArchetypePart.ref("frame", "front"),
      back: AutoMovieArchetypePart.ref("frame", "back"),
      frontTip: AutoMovieArchetypePart.ref("frame", "frontTip"),
      backTip: AutoMovieArchetypePart.ref("frame", "backTip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      front: AutoMovieArchetypePart.ref("frame", "front"),
      back: AutoMovieArchetypePart.ref("frame", "back"),
      frontTip: AutoMovieArchetypePart.ref("frame", "frontTip"),
      backTip: AutoMovieArchetypePart.ref("frame", "backTip"),
    },
  });
}


