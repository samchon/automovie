import type { IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingBody } from "@automovie/interface";

import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";
import { turnBy } from "./turnBy";

const OPEN = { type: "open" } as const;

/** A gantry: a pad that slides along Z and up and down below a fixed beam. */
const gantry = (most: number): IAutoMovieRig => ({
  type: "rig", id: "gantry",
  links: [{ id: "beam", mass: null, solids: [] }, { id: "pad", mass: null, solids: [] }],
  joints: [{
    id: "slide", parent: "beam", child: "pad", frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [
        { id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -5, most: 5 }, rest: 0 },
        { id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -1, most }, rest: 0 },
      ],
    },
  }],
  sites: [{
    id: "face", on: { type: "link", id: "pad", frame: { position: TRIAL_ORIGIN.position, rotation: turnBy("z", 180) } }, surface: { type: "point" },
  }],
});

interface IStage {
  readonly clear: number;

  /** Metres that the pad goes between both contacts. */
  readonly way: number;

  /** Metres that the base lifts the pad half way. */
  readonly own?: number;

  /** The end of the range of the upright slide, metres. */
  readonly most?: number;

  /** Whether the pad comes down again. */
  readonly lands?: boolean;

  /** Clearance at the end of the first contact, defaults to `clear`. */
  readonly firstClear?: number;

  /** Named moment where the approach to the second contact begins. */
  readonly approachFrom?: string;

  /** What the pad touches. The ground if it is absent. */
  readonly on?: { readonly body: IAutoMovieStagingBody; readonly site: string };
}

/** The pad lies on the ground until 1 s and again from 3 s on. A base leads it there. */
export const liftStage = ({ clear, way, own = 0, most = 1, lands = true, firstClear = clear, approachFrom, on = { body: placeGround(), site: "floor" } }: IStage): IAutoMovieStaging => {
  const contact = (id: string, from: string, to: string, z: number) =>
    meetAt(id, spanOf(atMoment(from), atMoment(to)), {
      type: "offset", from: onBody(on.body.id, on.site), by: { position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation },
    }, onBody("gantry", "face"), {
      hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
      begin: {
        over: 0,
        clear: id === "first" ? firstClear : clear,
        ...(id === "second" && approachFrom !== undefined ? { approach: { from: atMoment(approachFrom) } } : {}),
      },
      end: { over: 0, clear: id === "first" ? firstClear : clear },
    });
  const key = (at: string, along: number, up: number) =>
    ({ at: atMoment(at), values: [{ of: "slide", axis: "along", value: along }, { of: "slide", axis: "up", value: up }] });
  return {
    ...TRIAL_SETTING, id: "lifts", end: atMoment("end"),
    bodies: [on.body, placeBody("gantry", gantry(most), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("leaves", 1), momentAt("half", 2), momentAt("lands", 3), momentAt("end", 4),
      baseOf("goes", "gantry", spanOf(atMoment("begin"), atMoment("end")), [
        key("begin", 0, 0), key("leaves", 0, 0), key("half", way / 2, own), key("lands", way, 0), key("end", way, 0),
      ]),
      contact("first", "begin", "leaves", 0),
      ...(lands ? [contact("second", "lands", "end", way)] : []),
    ],
  };
};
