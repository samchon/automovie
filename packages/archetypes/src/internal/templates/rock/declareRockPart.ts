import { ROCK_BANDS } from "./ROCK_BANDS";
import { ROCK_COLOR } from "./ROCK_COLOR";
import { ROCK_UNITS } from "./ROCK_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeStone } from "../../../primitives/shapes/AutoMovieArchetypeStone";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeRock } from "../../../templates/nature/AutoMovieArchetypeRock";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A loose stone standing on its base, weighed by its density. */
export function declareRockPart(
  input: AutoMovieArchetypeRock.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizeBands: typeof AutoMovieArchetypeRock.BANDS = ROCK_BANDS;
  const defaultColor: typeof AutoMovieArchetypeRock.COLOR = ROCK_COLOR;
  const units: typeof AutoMovieArchetypeRock.UNITS = ROCK_UNITS;
  const kind = input.kind ?? "cobble";
  const bands = sizeBands[kind];
  const ball = input.form === "ball";
  const seeded = !ball && input.outline !== undefined;
  const diameter: M = input.diameter ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bands.diameter.minimum, bands.diameter.maximum])]);
  const height: M = ball ? diameter : (input.height ?? AutoMovieArchetypeMeasure.product([0.7, diameter]));
  const breadth: M = input.breadth ?? diameter;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const halfHeight = AutoMovieArchetypeMeasure.product([0.5, height]);
  const density: M = input.densityKgPerM3 ?? 2660;
  const matter = {
    material: input.material ?? "stone",
    color: input.color ?? defaultColor,
    weight: { type: "density" as const, kgPerM3: density },
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfHeight, 0], [-1, 0, 0], [0, 1, 0]),
      length: breadth,
      radius,
    }),
    ...(seeded
      ? {
          top: AutoMovieArchetypeContact.point({
            frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
            project: { type: "farthest", toward: [0, 1, 0] },
          }),
          side: AutoMovieArchetypeContact.point({
            frame: AutoMovieArchetypeLocalFrame.turns([0, halfHeight, 0], []),
            project: { type: "exit", toward: [0, 0, 1] },
          }),
        }
      : {
          top: AutoMovieArchetypeContact.top({
            frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []),
            radius,
          }),
          side: AutoMovieArchetypeContact.point({
            frame: AutoMovieArchetypeLocalFrame.turns([0, halfHeight, AutoMovieArchetypeMeasure.product([0.5, breadth])], []),
          }),
        }),
  };
  let base: IAutoMoviePartLeaf;
  if (ball) {
    base = AutoMovieArchetypeTurned.ball({
      matter,
      radius,
      ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
    });
  } else if (seeded) {
    base = AutoMovieArchetypeStone.part({
      matter,
      diameter,
      height,
      breadth,
      ...(input.corners === undefined ? {} : { corners: input.corners }),
      seed: input.outline!,
      ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
    });
  } else if (input.breadth !== undefined) {
    const block = AutoMovieArchetypeBlock.part({
      matter,
      width: diameter,
      height,
      depth: breadth,
      by: "bottom",
      ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
    });
    base = { ...block, sites };
  } else {
    base = AutoMovieArchetypeTurned.solid({
      matter,
      stations: [
        { y: 0, radius },
        { y: height, radius },
      ],
      ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
    });
  }
  const body: IAutoMoviePartLeaf = {
    ...base,
    sites,
  };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const root = AutoMovieArchetypePart.frame(ports);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      stone: AutoMovieArchetypePart.use(body),
    },
    joins: {
      stone: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "base"),
        AutoMovieArchetypePart.ref("stone", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("stone", "grip"),
      top: AutoMovieArchetypePart.ref("stone", "top"),
      side: AutoMovieArchetypePart.ref("stone", "side"),
    },
    draw: { family: "rock", units },
  });
}
