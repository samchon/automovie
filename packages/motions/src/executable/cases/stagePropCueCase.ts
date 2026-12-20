import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieHumanInput,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStageFight } from "../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanReaction } from "../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { requireValue } from "./requireValue";

export namespace stagePropCueCase {
  export interface IStage {
    markerBody?: IAutoMovieBody;
    knockdown?: Omit<Parameters<typeof AutoMovieMotionHumanReaction.knockdown>[0], "hold">;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/stagePropCueCase.ts",
  line: 34,
  column: 3,
} as const;

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const MARKER_SHAPES: IAutoMoviePhysicalShape[] = [
  {
    id: "marker",
    kind: "capsule",
    material: "rubber",
    transform: ORIGIN,
    radius: 0.0225,
    halfLength: 0.04,
  },
];

/** A rehearsal marker rises and returns while the other actor performs a screen fall. */
export function stagePropCueCase(
  compiler: AutoMovieCompiler,
  out: IMotionCaptureCase[],
  subject: IAutoMovieHumanInput,
  suffix: string,
  stage: stagePropCueCase.IStage = {},
): void {
  const name: string = `stagefight-prop-cue-fall${suffix}`;
  const performers = [
    { subject: "a", body: subject, at: { x: -0.6, y: 0, z: 0 } },
    { subject: "b", body: subject, at: { x: 0.6, y: 0, z: 0 } },
  ];
  const built = FamilyCaseKit.attempt(out, name, (): IMotionCaptureCase => {
    const markerBody = need(stage.markerBody, "Prop cue case needs marker mass declaration.");
    const fall = need(stage.knockdown, "Prop cue case needs knockdown seated and roll durations.");
    const marker = rigidCaptureProp(
      {
        id: "marker",
        location: LOCATION,
        frame: ORIGIN,
        points: {},
        held: { subject: "a", side: "right", site: "grip" },
      },
      "rehearsal-marker",
      markerBody,
      MARKER_SHAPES,
      [
        {
          id: "grip",
          kind: "handle",
          frame: AutoMovieGeometryTransform.identity(),
          extent: null,
          grip: "power",
          aperture: 0.045,
        },
      ],
    );
    const entry = FamilyCaseKit.perform(compiler, {
      name: `${name}-entry`,
      seed: name,
      location: LOCATION,
      performers,
      props: [marker],
      composition: [
        AutoMovieMotionHumanChain.subject("a"),
        AutoMovieMotionHumanChain.subject("b"),
      ],
    });
    const entrySample = requireValue(entry.reader.read({ filmSecond: entry.reader.interval.start }));
    const root = entrySample.performers.find((actor) => actor.id === "a")?.root;
    if (root === undefined || root === null) throw new Error("Missing entry root for a.");
    const held = requireValue(entry.reader.prop("marker", { filmSecond: entry.reader.interval.start }));
    const resting = AutoMovieGeometryRigidTransform.prepareRelative(root)(held);
    const pose: IAutoMovieRigidTransform = {
      ...resting,
      position: { ...resting.position, y: resting.position.y + 0.05 },
    };
    const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(compiler, {
      name,
      seed: name,
      location: LOCATION,
      performers,
      props: [marker],
      composition: [
        AutoMovieMotionHumanChain.subject("a").play({
          id: "display-marker",
          location: LOCATION,
          ...AutoMovieMotionHumanStageFight.propCue({
            performer: "a",
            prop: "marker",
            hand: "right",
            pose,
            approach: 0.6,
            hold: 0.6,
            recover: 0.6,
          }),
        }),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "knockdown",
          location: LOCATION,
          ...AutoMovieMotionHumanReaction.knockdown({ ...fall, hold: 1 }),
        }).sync({
          type: "instant",
          performer: "a",
          anchor: "display-marker",
          calls: [],
          iterations: [],
          name: "accent",
        }),
      ],
    });
    const accent: number = FamilyCaseKit.event(reader, "accent", "a", "display-marker");
    const restore: number = FamilyCaseKit.event(reader, "restore", "a", "display-marker");
    const fallAction = reader.actions.find((row) => row.performer === "b" && row.action === "knockdown");
    if (fallAction === undefined) throw new Error("Missing knockdown action on b.");
    const answer: number = fallAction.interval.start;
    const end: number = reader.interval.end;
    const local = (filmSecond: number): IAutoMovieVector3 => {
      const sample = requireValue(reader.read({ filmSecond }));
      const aRoot = sample.performers.find((actor) => actor.id === "a")?.root;
      if (aRoot === undefined || aRoot === null) throw new Error(`Missing root for a at ${filmSecond} s.`);
      const propFrame = requireValue(reader.prop("marker", { filmSecond }));
      return AutoMovieGeometryRigidTransform.prepareRelative(aRoot)(propFrame).position;
    };
    const heldGap: number = AutoMovieGeometryVector3.distance(pose.position, local((accent + restore) / 2));
    const returnGap: number = AutoMovieGeometryVector3.distance(resting.position, local(end));
    return FamilyCaseKit.figures(compiler, reader, bodies, {
      name,
      times: FamilyCaseKit.times(reader.interval, 0.1, [
        [accent, "accent"],
        [restore, "restore"],
        [FamilyCaseKit.event(reader, "down", "b", "knockdown"), "down"],
      ]),
      solids: [FamilyCaseKit.solid(reader, "marker", MARKER_SHAPES, 0xea9d31)],
      verdicts: [
        ...everydayVerdicts.standard({ motion, reader }, "a"),
        ...everydayVerdicts.standard({ motion, reader }, "b"),
        everydayVerdicts.within("marker rests at the display pose", heldGap, AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "mm"),
        everydayVerdicts.within("marker returns to the entered pose", returnGap, AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "mm"),
        { name: "the fall starts on the marker's accent", passed: accent === answer, detail: `accent ${accent} s, fall ${answer} s` },
      ],
      diagnostics: warnings,
    });
  });
  if (built !== null) out.push(built);
}
