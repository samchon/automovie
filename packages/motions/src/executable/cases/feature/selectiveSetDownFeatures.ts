import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSelectiveSetDown } from "../../../templates/interaction/handling/AutoMovieMotionHumanSelectiveSetDown";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface ISelectiveSetDownStage {
  table?: Omit<Extract<AutoMovieArchetypeTable.IParams, { kind: "dining" }>, "location" | "kind" | "id"> & {
    seed?: number;
  };
  block?: IAutoMovieBody;
  timing?: AutoMovieMotionHumanSelectiveSetDown.IProps["timing"];
}

/**
 * One hand gathers two small blocks from a table, rests only the selected one on
 * the mark and keeps the other in its palm: the right hand with three digits, and the
 * left one with the thumb and the index finger alone.
 */
export function selectiveSetDownFeatures(
  stage: ISelectiveSetDownStage = {},
): readonly IMotionFeatureCase[] {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "selectiveSetDown/sort",
  });
  const site = (prop: string): IMotionFeaturePoint => ({
    type: "site",
    prop,
    site: "grip",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return ([
    ["handling-selective-set-down", "right", undefined],
    ["handling-selective-set-down-left-two-digits", "left", ["Thumb", "Index"]],
  ] as const).map(([name, hand, pinch]): IMotionFeatureCase => {
    // The side of the working hand along the world's x.
    const out: 1 | -1 = hand === "left" ? 1 : -1;
    const part = hand === "left" ? "leftHand" : "rightHand";
    return {
      name,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const blockBody = stage.block ?? DEFAULT_BLOCK;
        const { seed, ...tableParams } = stage.table ?? DEFAULT_TABLE;
        const location = here();
        const table = AutoMovieArchetypeTable.create(
          { ...tableParams, kind: "dining", id: "table", location },
          seed,
        );
        // Just ahead of the working hand.
        const z = 0.45;
        return {
          model: table,
          site: "top",
          place: (top) => ({
            props: [
              AutoMovieMotionHumanObject.prop({
                id: "table",
                location,
                subject: table,
                frame: { position: { x: 0.4 * out, y: 0, z: 0.7 }, rotation: IDENTITY },
                fixed: true,
              }),
              block("selected", { x: 0.2 * out, y: top.y, z }, blockBody),
              block("retained", { x: 0.3 * out, y: top.y, z }, blockBody),
            ],
          }),
        };
      },
      get composition() {
        return AutoMovieMotionHumanSelectiveSetDown.stage({
          id: "selectiveSetDown/sort",
          location: here(),
          performer: "a",
          hand,
          ...(pinch === undefined ? {} : { pinch }),
          selected: { prop: "selected", grip: "grip" },
          retained: { prop: "retained", grip: "grip" },
          table: { prop: "table", face: "top", mark: { x: 0.05 * out, y: 0, z: 0 } },
          timing: stage.timing ?? DEFAULT_TIMING,
          setback: 0.05, retreat: 0.05,
        });
      },
      promises: [
        {
          type: "order",
          instants: [
            at("retainedGrip"),
            at("selectedGrip"),
            at("settled"),
            at("release"),
          ],
        },
        // The selected block rests on the table once let go; the other leaves it.
        {
          type: "travel",
          point: site("selected"),
          from: at("settled"),
          to: end,
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: site("selected"),
          from: start,
          to: at("settled"),
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: site("retained"),
          from: start,
          to: end,
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        { type: "contact", part, with: "retained", open: true, during: { type: "between", from: at("selectedGrip"), to: end } },
        { type: "contact", part, with: "selected", open: false, during: { type: "at", instants: [end] } },
      ],
    };
  });
}

/** A small wooden block with a precision grip over its top. */
function block(
  subject: string,
  at: { x: number; y: number; z: number },
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const size = { x: 0.03, y: 0.02, z: 0.03 };
  return rigidCaptureProp(
    {
      id: subject,
      location: here(),
      frame: { position: at, rotation: IDENTITY },
      points: {},
    },
    subject,
    body,
    [
      {
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: size.y / 2, z: 0 },
          rotation: IDENTITY,
        },
        kind: "box",
        halfExtents: { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
      },
    ],
    [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: size.y / 2, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: size.x, length: size.z },
      ),
    ],
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const DEFAULT_TABLE: NonNullable<ISelectiveSetDownStage["table"]> = {
  mass: 25,
  seed: 1,
};

const DEFAULT_BLOCK: IAutoMovieBody = {
  mass: 0.05,
  centerOfMass: { x: 0, y: 0.01, z: 0 },
};

const DEFAULT_TIMING: NonNullable<ISelectiveSetDownStage["timing"]> = {
  reach: 0.45,
  load: 0.12,
  stow: 0.35,
  carry: 0.4,
  open: 0.15,
  withdraw: 0.35,
};
