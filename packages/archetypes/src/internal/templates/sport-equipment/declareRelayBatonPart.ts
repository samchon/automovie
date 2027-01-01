import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

/** Declare the relay baton as one hollow turned tube with rolled-in rim finish and hand/end sites. */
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
    drawing: input.drawing ?? SPORT_DRAWINGS.relayBatonTube,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.product([0.5, length]), 0],
      SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
    ),
    length,
    radius,
  });
  const front = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
    radius,
  });
  const back = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Y),
    radius,
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      grip: AutoMovieArchetypeLocalFrame.port(grip.frame, "support"),
      front: AutoMovieArchetypeLocalFrame.port(front.frame, "support"),
      back: AutoMovieArchetypeLocalFrame.port(back.frame, "support"),
      frontTip: AutoMovieArchetypeLocalFrame.port(front.frame, "support"),
      backTip: AutoMovieArchetypeLocalFrame.port(back.frame, "support"),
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
