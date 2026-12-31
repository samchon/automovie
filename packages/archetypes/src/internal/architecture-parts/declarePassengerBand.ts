import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { facing } from "../part-templates/mechanism/facing";
import { placedPort } from "../part-templates/placedPort";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

/**
 * Carry each tread and the grips beside it on the same closed course. In the
 * frame of the course +X points down, +Y to the left and +Z along the run.
 */
export function declarePassengerBand({
  name, shape, solid, pitch, width, rail, handrail, railDiameter, start = 0,
}: {
  readonly name: "step" | "pallet";
  readonly shape: NonNullable<IAutoMoviePartUse["course"]>["shape"];
  readonly solid: IStandingBodies.Solid;
  readonly pitch: number;
  /** Distance from the comb to the first tread's centre on the upper run. */
  readonly start?: PartMeasure;
  readonly width: PartMeasure;
  readonly rail: PartMeasure;
  readonly handrail: PartMeasure;
  readonly railDiameter: number;
}): Pick<IStandingBodies, "mounts" | "exports"> {
  const grip = (y: PartMeasure) => gripSite(
    pitch, MEASURE.times(0.5, railDiameter), [MEASURE.times(-1, handrail), y, 0], facing("-x", "+z"),
  );
  const tread = declareStandingBodies({
    base: "tread",
    bodies: {
      tread: {
        solids: { plate: solid },
        sites: {
          [name]: padSite([width, pitch], [0, 0, 0], facing("-x", "+y")),
          leftGrip: grip(rail),
          rightGrip: grip(MEASURE.times(-1, rail)),
        },
      },
    },
  });
  const contacts = (use: string) => Object.fromEntries(
    [name, "leftGrip", "rightGrip"].map((id) => [id, { use, name: id, each: "copy" as const }]),
  );
  const places = contacts("treads");
  const band: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "comb",
    uses: {
      comb: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: placedPort({ accepts: "base" }) })),
      treads: AutoMovieArchetypePart.use(tread, {
        course: {
          shape,
          spacing: { most: pitch },
          travels: { by: "run", step: "distance" },
        },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("comb", "base"), ...places },
    sites: places,
    controls: { run: { channel: "run" } },
    rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
  });
  const exported = contacts("carrier");
  return {
    mounts: {
      carrier: { body: "truss", part: band, at: [0, 0, start], turn: facing("+x", "-y") },
    },
    exports: {
      ports: exported,
      sites: exported,
      controls: { run: AutoMovieArchetypePart.ref("carrier", "run") },
    },
  };
}
