import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { findComforts } from "../motion-measuring/findComforts";
import { prepareCover } from "../motion-measuring/prepareCover";
import { prepareVolume } from "../motion-measuring/prepareVolume";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "./IAskedRange";
import type { StatementAsk } from "./StatementAsk";
import { tellMeasured } from "./tellMeasured";

/**
 * What a goal on a measure asks of a pose.
 *
 * A speed, a slip, a way covered, a force and a power belong to the movement, so no single pose fulfils them. The
 * balance of a mass is kept by the edges of what carries it. These ask nothing here, and the
 * judge of the movement tells how far each of them was reached.
 *
 * An area that is covered is seen along the normal of the site below it. Whether one site lies
 * on the other one is what a relation between them asks.
 */
export function askMeasure(
  staging: IAutoMovieResolvedStaging,
  number: number,
  reader: IMeasureReader,
  asked: IAskedRange,
  tolerance: number,
  findings: StagedFinding[],
): readonly StatementAsk[] {
  const lacks = (missing: string): readonly StatementAsk[] => {
    findings.push(
      tellMeasured(
        number,
        "missing",
        `What the measure ${reader.type} is read from`,
        `This is missing: ${missing}. No pose is solved for the measure ${reader.type}.`,
        "State it in the rig, or measure something that the rig states.",
      ),
    );
    return [];
  };
  switch (reader.type) {
    case "distance":
    case "angle":
    case "coordinate":
      return [{ type: "measure", reader, asked, tolerance }];
    case "solids":
      return [{ type: "solids", asked, tolerance }];
    case "cover": {
      const cover = prepareCover(staging, reader.of, reader.on);
      if (typeof cover === "string") return lacks(cover);
      const { arm, base, frame, share } = cover;
      // A site that stands on its edge is seen as a line, which has no area in common with anything.
      const read: typeof share = (seen) => share(seen) || 0;
      return [
        {
          type: "seen",
          base,
          parts: [{ frame, size: arm, read }],
          unit: "share",
          asked,
          tolerance,
        },
      ];
    }
    case "volume": {
      const parts = prepareVolume(staging, reader.of);
      if (typeof parts === "string") return lacks(parts);
      return [
        {
          type: "seen",
          base: reader.plane,
          unit: "m3",
          asked,
          tolerance,
          parts: parts.map(({ frame, solid, below }) => ({
            frame,
            size: solid.arm,
            read: (seen) => {
              const [least, most] = below(seen);
              return (least + most) / 2;
            },
          })),
        },
      ];
    }
    case "comfort": {
      const uses = findComforts(staging.bodies[reader.body]!, reader.by);
      return typeof uses === "string"
        ? lacks(uses)
        : [{ type: "comfort", body: reader.body, uses, asked, tolerance }];
    }
    case "direction":
    case "effort":
    case "load":
    case "power":
    case "rate":
    case "slip":
    case "speed":
    case "support":
    case "travel":
      return [];
  }
}
