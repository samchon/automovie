import type { IAutoMovieInstantNamed } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { promised } from "./promised";

/** A walk on a line puts each foot down on it in turn, carries the body along and ends standing on both feet. */
export function lineWalkCases(): readonly IStagedCase[] {
  return [{
    name: "balance-line-walk",
    stage: () => {
      const placed = placePerson({ id: "a", person: "m-average", at: { x: 0, y: 0, z: 0 } });
      const { height } = placed;
      // Hips that are a little lower than in standing leave both legs room for the step.
      const hips = (y: number, z: number) => ({ frame: onPart("a"), in: { type: "world" } as const, place: { y: y * height, z }, facing: 0, spread: { distance: 0.05, angle: 5 } });
      const beat = (name: string, arrives: number, y: number, z: number) => ({ name, arrives, sets: null, turns: null, root: hips(y, z), named: [], joints: [], free: [] });
      /** The free foot in the middle of its way, lifted and led past the other one. */
      const swings = (foot: Foot, name: string, from: string, x: number, z: number) => ({
        ...beat(name, 0.5, 0.96, z), sets: from,
        named: [{ frame: onPart("a", foot), in: { type: "world" } as const, place: { x, y: LIFT, z }, spread: { distance: 0.01, angle: 5 } }],
      });
      const stands = (foot: Foot, z: number, from: string, to: string | null) => ({ a: worldAt({ x: 0, y: 0, z }), b: onPart("a", foot), from, to, sets: null });
      const starts = (foot: Foot, to: string) => ({ a: onPart("ground", "top"), b: onPart("a", foot), hold: keptFrom(STAGE_START), from: "begin", to, sets: null });
      const moment = (name: string): IAutoMovieInstantNamed => at(`walk/${name}`);
      return {
        seconds: 4.6, bodies: [GROUND, placed.body], declarations: [placed.declaration],
        statements: [
          AutoMovieMotionPassage.course({
            id: "walk", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
            beats: [
              { ...beat("ready", 0.5, 0.97, 0.03), sets: "begin" },
              swings("rightSole", "swing1", "ready", -0.12, 0.1), beat("footfall1", 0.5, 0.96, 0.15),
              swings("leftSole", "swing2", "footfall1", 0.12, 0.3), beat("footfall2", 0.5, 0.96, 0.45),
              swings("rightSole", "swing3", "footfall2", -0.12, 0.6), beat("footfall3", 0.5, 0.96, 0.75), beat("settled", 0.8, 0.97, 0.75),
            ],
            contacts: [
              starts("leftSole", "footfall1"), starts("rightSole", "ready"),
              stands("rightSole", 0.3, "footfall1", "footfall2"), stands("leftSole", 0.6, "footfall2", null), stands("rightSole", 0.9, "footfall3", null),
            ],
          }),
          ...([["rightSole", "swing1"], ["leftSole", "swing2"], ["rightSole", "swing3"]] as const).map(([foot, swing]) =>
            promised(`${swing} is lifted`, here(), moment(swing), { type: "distance", from: onPart("ground", "top"), to: onPart("a", foot), along: { x: 0, y: 1, z: 0 } }, { least: 0.75 * LIFT })),
          promised("the body goes along", here(), moment("footfall3"), {
            type: "distance", from: held(onPart("a"), moment("footfall1")), to: onPart("a"), along: { x: 0, y: 0, z: 1 },
          }, { least: 0.45 }),
          promised("it ends standing", here(), moment("end"), { type: "distance", from: onPart("ground", "top"), to: onPart("a"), along: { x: 0, y: 1, z: 0 } }, { least: 0.9 * height }),
        ],
      };
    },
  }];
}

type Foot = "leftSole" | "rightSole";

/** Metres by which a foot is lifted in the middle of its swing. */
const LIFT: number = 0.04;
