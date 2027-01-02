import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a golf tee as a turned stem, lip and optional buried spike on the turf line. */
export function declareGolfTeePart(input: {
  readonly height?: M;
  readonly buried?: M;
  readonly stem?: M;
  readonly head?: M;
  readonly seat?: M;
  readonly lip?: M;
  readonly lipWidth?: M;
  readonly flare?: M;
  readonly point?: M;
  readonly densityKgPerM3?: number;
  readonly material?: string;
  readonly color?: string;
} = {}): IAutoMoviePartAssembly {
  const height = input.height ?? 0.015;
  const stem = input.stem ?? 0.0018;
  const head = input.head ?? 0.0055;
  const seat = input.seat ?? 0.003;
  const lip = input.lip ?? 0.00045;
  const lipWidth = input.lipWidth ?? 0.0004;
  const flare = input.flare ?? 0.003;
  const point = input.point ?? 0.0004;
  const root = AutoMovieArchetypeMeasure.difference(height, flare);
  const swell = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.difference(head, stem),
    AutoMovieArchetypeMeasure.ratio(flare, AutoMovieArchetypeMeasure.sum([flare, lip])),
  ]);
  const brim = AutoMovieArchetypeMeasure.sum([stem, swell]);
  const matter = {
    material: input.material ?? "wood",
    color: input.color ?? "#dca96c",
    weight: { type: "density" as const, kgPerM3: input.densityKgPerM3 ?? 600 },
  };
  const body = AutoMovieArchetypeTurned.solid({
    matter,
    stations: [
      { y: 0, radius: stem },
      { y: root, radius: stem },
      { y: height, radius: brim },
    ],
  });
  const lipBody = AutoMovieArchetypeTurned.solid({
    matter,
    stations: [
      { y: 0, radius: brim, bore: seat },
      { y: lip, radius: head, bore: AutoMovieArchetypeMeasure.difference(head, lipWidth) },
    ],
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const lipAt = AutoMovieArchetypeLocalFrame.turns([0, height, 0], []);
  const cup = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []),
    radius: seat,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bodyMount: { frame: identity, accepts: "support" },
    lipMount: { frame: lipAt, accepts: "support" },
    seat: { frame: cup.frame, accepts: "support" },
    mount: { frame: cup.frame, accepts: "support" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, { seat: cup, mount: cup })),
    tee: AutoMovieArchetypePart.use(body),
    lip: AutoMovieArchetypePart.use(lipBody),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    tee: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bodyMount"), AutoMovieArchetypePart.ref("tee", "base")),
    lip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "lipMount"), AutoMovieArchetypePart.ref("lip", "base")),
  };
  if (input.buried !== undefined) {
    const spike = AutoMovieArchetypeTurned.solid({
      matter,
      stations: [
        { y: 0, radius: point },
        { y: input.buried, radius: stem },
      ],
    });
    const spikeAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0, input.buried), 0], []);
    ports.spikeMount = { frame: spikeAt, accepts: "support" };
    uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, { seat: cup, mount: cup }));
    uses.spike = AutoMovieArchetypePart.use(spike);
    joins.spike = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "spikeMount"), AutoMovieArchetypePart.ref("spike", "base"));
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      seat: AutoMovieArchetypePart.ref("frame", "seat"),
      mount: AutoMovieArchetypePart.ref("frame", "mount"),
    },
    sites: {
      seat: AutoMovieArchetypePart.ref("frame", "seat"),
      mount: AutoMovieArchetypePart.ref("frame", "mount"),
    },
  });
}
