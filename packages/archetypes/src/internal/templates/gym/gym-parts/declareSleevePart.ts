import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { MEASURE } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { asPartUse } from "../part-templates/asPartUse";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";
import { sleeveFit } from "./sleeveFit";

/**
 * A sleeve that turns about its own `+Y` on a bearing at `base`, with the plates installed on
 * it one after another.
 *
 * The first plate goes on against the collar, and each further one at the `next` of the one
 * before it, so `mount` is always where another plate goes on. `end` stays with the bearing.
 */
export function declareSleevePart(
  params: AutoMovieArchetypeSleeve.ISleeveParams,
): IAutoMoviePartAssembly {
  const { length, diameter, collarWidth, kg } = params;
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const round = { type: "round", radius } as const;
  const [collar, far] = [
    placedPort({ at: [0, collarWidth, 0], fit: sleeveFit(diameter, params) }),
    placedPort({ at: [0, length, 0] }),
  ];
  const uses: Record<string, IAutoMoviePartUse> = {
    bearing: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          base: placedPort({ accepts: "both" }),
          axle: placedPort({}),
          end: far,
        },
        { end: { frame: far.frame, surface: round } },
      ),
    ),
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: roundRod(length, radius),
          material: params.material ?? "steel",
          color: params.color ?? LOAD_COLORS.barbell.sleeves,
          roughness: STOCK_ROUGHNESS,
          weight: { type: "measured", kg },
        },
        ports: { pivot: placedPort({ accepts: "base" }), mount: collar },
        sites: { mount: { frame: collar.frame, surface: round } },
        drawing: params.drawing ?? APPARATUS_DRESSES.barSleeve,
      }),
    ),
  };
  // Keep each installation separate until the compiler merges the named children.
  // Repeated keys must reach the compiler instead of overwriting an earlier plate.
  const plates: IAutoMoviePartAssembly.IGroupBody[] = [];
  let mount: IAutoMoviePartRef = AutoMovieArchetypePart.ref("body", "mount");
  for (const { key, part, port = "base" } of params.plates ?? []) {
    plates.push({
      uses: { [key]: asPartUse(part) },
      joins: { [`install/${key}`]: AutoMovieArchetypePart.fixed(mount, AutoMovieArchetypePart.ref(key, port)) },
    });
    mount = AutoMovieArchetypePart.ref(key, "next");
  }
  return AutoMovieArchetypePart.assemble({
    base: "bearing",
    uses,
    ...(plates.length > 0 && {
      groups: [{
        index: "installation",
        count: {
          name: "plates", value: plates.length, least: 1,
          reason: "Every installed plate has its own name and bore.",
        },
        cycle: plates,
      }],
    }),
    joins: {
      spin: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("bearing", "axle"),
        AutoMovieArchetypePart.ref("body", "pivot"),
        params.spinRange ?? "endless",
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("bearing", "base"), mount, end: AutoMovieArchetypePart.ref("bearing", "end") },
    sites: { mount, end: AutoMovieArchetypePart.ref("bearing", "end") },
    controls: { spin: { joint: "spin" } },
  });
}
