import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import { TURNSTILE_UNITS } from "./TURNSTILE_UNITS";
import { declarePaddleLeaves } from "./declarePaddleLeaves";
import { declareTripodBarrier } from "./declareTripodBarrier";
import { declareTurnstileCabinets } from "./declareTurnstileCabinets";
import { tieTripodArms } from "./tieTripodArms";

/** A tripod turnstile beside one cabinet, or a flap gate between two. */
export function createTurnstileArchetype(
  params: AutoMovieArchetypeTurnstile.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTurnstile.Affordance,
  AutoMovieArchetypeTurnstile.Dimension
> {
  const { kind, location, id, ...fixed } = params;
  const cabinets = declareTurnstileCabinets(kind);
  const barrier =
    kind === "tripod" ? declareTripodBarrier() : declarePaddleLeaves();
  return {
    type: "model",
    location,
    id: id ?? "turnstile",
    name: kind === "tripod" ? "tripod turnstile" : "flap gate",
    draw: {
      family: "turnstile",
      units: TURNSTILE_UNITS,
      seed,
      fixed,
      limits: authoredLimits(TURNSTILE_UNITS, {
        passageWidth: "People walk between the cabinets.",
        cabinetWidth: "The cabinet houses the drive.",
        cabinetHeight: "The cabinet stands on the floor.",
        cabinetLength: "The cabinet runs along the passage.",
        plinthHeight: "The plinth lifts the body off the floor.",
        lidThickness: "The lid closes the body.",
        cabinetRecess: "Plinth and lid stand back from the body's faces.",
        endRadius: "The body's upper ends are round.",
        readerInset: "The reader stands in from the lid's entrance end.",
        readerWidth: "The reader takes a card.",
        readerLength: "The reader takes a card.",
        readerHeight: "The reader stands on the lid.",
        mass: "Weigh the assembled gate.",
      }),
      choices: {
        kind: {
          value: kind,
          options: {
            tripod: {
              limits: authoredLimits(TURNSTILE_UNITS, {
                armHeight: "The level arm bars the passage above the floor.",
                hubReach: "The hub's head stands off the cabinet's face.",
                hubDiameter: "The hub holds three arms.",
                armLength: "The arm bars the passage.",
                armDiameter: "The arm is a solid bar.",
              }),
            },
            flap: {
              limits: authoredLimits(TURNSTILE_UNITS, {
                leafHeight: "The leaf bars the passage.",
                leafThickness: "The leaf is a solid pane.",
                leafClearance: "The leaf hangs above the floor.",
                leafGap: "The leaves meet without touching.",
                postDiameter: "The leaf turns on a solid post.",
                bearingHeight: "A bearing holds each end of the post.",
              }),
            },
          },
        },
      },
      constraints: [...cabinets.constraints, ...barrier.constraints],
    },
    parts: [...cabinets.parts, ...barrier.parts],
    connections: [...cabinets.connections, ...barrier.connections],
    relations: [...cabinets.relations, ...barrier.relations],
    joints: barrier.joints,
    sites: touching([...cabinets.sites, ...barrier.sites]),
    rig:
      kind === "tripod"
        ? tieTripodArms<AutoMovieArchetypeTurnstile.Dimension>("barrierArm", 360)
        : {
            channels: [releaseChannel("release")],
            couplings: ["leftPaddleLeaf", "rightPaddleLeaf"].map((leaf) =>
              shutUntilAny<AutoMovieArchetypeTurnstile.Dimension>(leaf, [
                { by: "release" },
              ]),
            ),
          },
    physics: { mass: { dimension: "mass" }, material: "steel", rests: "steel" },
  };
}
