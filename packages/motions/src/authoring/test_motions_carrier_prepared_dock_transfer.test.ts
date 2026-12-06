import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the public dock command's timing and both soles in their material frames.
 *
 * Scenarios:
 *
 * 1. Enter a co-moving dock at film second 3. The carrier template names
 *    its four cues. The same command accepts other names and either lead.
 * 2. The level deck is attached to a rolled prop that rises and slides away
 *    on its own after trailing touchdown. The root changes carriers without
 *    a pose jump, and both soles keep their deck marks on reverse seeks.
 * 3. Each swing keys a 65 mm lift along the deck rectangle's normal.
 *    Preparation reads each moving frame at its keys and each certified
 *    stationary frame once. A missing rectangle refuses on the destination axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios give the placed clock, the split support and the adjacent geometry refusal.
 * @evidence contracts/development/testing.md#behavioral-verification The public command is composed and sampled on the stored body. The public template is checked for its cue names, decisive instant and cuts.
 * @evidence contracts/development/testing.md#independent-expectations Staged stance geometry and analytic carrier translation determine the sole marks. The fixed swing shares, midpoint lift and dock frames determine the read schedule and trajectory keys.
 */
export async function test_motions_carrier_prepared_dock_transfer(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const offset: number = 3;
  const contact: number = 1.64;
  const settledTime: number = 2 - 1e-6;
  const aboutX = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const sole = {
    left: place(body.surfaces.sockets.soleLeft),
    right: place(body.surfaces.sockets.soleRight),
  };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const entryPose: IAutoMoviePose = standing.entry.pose;
  const oldMarks: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: sole.left(entryPose),
    right: sole.right(entryPose),
  };
  const sourceEdge: number =
    Math.max(
      place(body.surfaces.sockets.toeLeft)(entryPose).z,
      place(body.surfaces.sockets.toeRight)(entryPose).z,
    ) + 0.008;
  const heelInset: number =
    Math.max(
      oldMarks.left.z - place(body.surfaces.sockets.heelLeft)(entryPose).z,
      oldMarks.right.z - place(body.surfaces.sockets.heelRight)(entryPose).z,
    ) + 0.018;
  const deckEdge: number = sourceEdge + 0.015;
  const landing: number = deckEdge + heelInset;

  /** Move both surfaces together through touchdown, then move just the deck. */
  function prop(
    subject: string,
    z: number,
    rising: boolean,
  ): IAutoMovieMotionHumanProp {
    const rotation = aboutX(rising ? 30 : 0);
    function frame(film: number): IAutoMovieRigidTransform {
      const time: number = film - offset;
      const departure: number = rising ? Math.max(0, time - contact) ** 2 : 0;
      return {
        position: {
          x: 0.16 * time + 0.2 * departure,
          y: 0.4 * departure,
          z,
        },
        rotation,
      };
    }
    return {
      subject,
      frame: frame(offset),
      motion: frame,
      points: {},
      affordances: [
        {
          id: "top",
          kind: "surface",
          frame: {
            ...AutoMovieEngineTransform.identity(),
            rotation: AutoMovieEngineQuaternion.inverse(rotation),
          },
          extent: null,
          width: 0.8,
          depth: 0.8,
        },
      ],
    };
  }

  const platform: IAutoMovieMotionHumanProp = prop(
    "platform",
    sourceEdge - 0.4,
    false,
  );
  const deck: IAutoMovieMotionHumanProp = prop("deck", deckEdge + 0.4, true);
  const params: IAutoMovieMotionHumanSupportTransfer = {
    from: { prop: "platform", surface: "top" },
    to: { prop: "deck", surface: "top" },
    docking: "co-moving",
    landing: { x: 0, z: landing - deck.frame.position.z },
    lead: "left",
    duration: 2,
  };
  const supports: IAutoMovieMotionHumanEntryState["supports"] = sides.map(
    (side) => ({
      part: `${side}Foot`,
      kind: "plant",
      support: { kind: "prop", subject: "platform" },
    }),
  );
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer> =
    motionActionContext(body, params, {
      offset,
      pose: standing.entry.pose,
      posture: standing.entry.posture,
      props: [platform, deck],
      supports,
    });
  const template: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanCarrier.supportTransfer(context);
  TestValidator.equals(
    "the carrier template keeps the four cues and cuts after trailing touchdown",
    {
      cues: template.events.map(({ name }) => name),
      decisive: template.decisive,
      cuts: [
        template.interrupts.stand?.[0]?.window.start,
        template.interrupts.walk?.[0]?.window.start,
      ],
    },
    {
      cues: ["leadToeOff", "leadContact", "trailToeOff", "trailContact"],
      decisive: "trailContact",
      cuts: ["trailContact", "trailContact"],
    },
  );

  const reads: Record<string, number[]> = { platform: [], deck: [] };
  const cues = {
    leadToeOff: "liftLead",
    leadContact: "plantLead",
    trailToeOff: "liftTrail",
    trailContact: "plantTrail",
  } as const;
  const otherLead: IAutoMovieMotionHumanStep.IDock<
    (typeof cues)[keyof typeof cues]
  > = { ...params, lead: "right", cues };
  const { phases, base } = AutoMovieMotionHumanStep.dock(
    withFrameReads(false),
    otherLead,
  );
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [],
      decisive: cues.trailContact,
    });
  TestValidator.equals(
    "two independent carrier inputs",
    motion.inputs.map(({ target }) => target),
    [
      { type: "root", entity: "platform" },
      { type: "root", entity: "deck" },
    ],
  );
  TestValidator.equals(
    "the trailing touchdown is decisive",
    [motion.decisive, motion.ends?.kind],
    ["plantTrail", "standing"],
  );
  TestValidator.predicate(
    "the authored duration is two seconds",
    nclose(motion.end, 2, 1e-9),
  );
  TestValidator.equals(
    "each foot transfers from platform to deck",
    motion.contacts.map(({ part, support }) => [part, support]),
    [
      ["leftFoot", { kind: "prop", subject: "platform" }],
      ["leftFoot", { kind: "prop", subject: "deck" }],
      ["rightFoot", { kind: "prop", subject: "platform" }],
      ["rightFoot", { kind: "prop", subject: "deck" }],
    ],
  );
  const windows = [
    [0, 0.55],
    [0.82, 1],
    [0, 0.18],
    [0.44, 1],
  ] as const;
  TestValidator.predicate(
    "plant windows open and close with the landings",
    motion.contacts.every(({ start, end }, index: number): boolean =>
      nclose(start, windows[index]![0], 1e-9) &&
      nclose(end, windows[index]![1], 1e-9),
    ),
  );
  const times = [0.36, 0.88, 1.1, contact] as const;
  TestValidator.equals(
    "the four contact cues are ordered",
    motion.events.map(({ name }) => name),
    ["liftLead", "plantLead", "liftTrail", "plantTrail"],
  );
  TestValidator.predicate(
    "cues fall at the authored seconds",
    motion.events.every(({ time }, index: number): boolean =>
      nclose(time, times[index]!, 1e-9),
    ),
  );
  const dockReads: readonly number[] = [
    0,
    contact,
    0.36,
    0.62,
    0.88,
    1.1,
    1.37,
  ];
  for (const samples of Object.values(reads))
    TestValidator.predicate(
      "each moving carrier is read once per authored key on the film clock",
      samples.length === dockReads.length &&
        samples.every((sample, index) => nclose(sample, offset + dockReads[index]!, 1e-9)),
    );

  const roots = base.tracks.filter((track) => track.type === "root");
  TestValidator.predicate(
    "the two live root tracks join at trailing contact",
    roots.length === 2 &&
      roots[0]!.input === base.inputs[0]!.name &&
      roots[1]!.input === base.inputs[1]!.name &&
      nclose(roots[0]!.end, contact, 1e-9) &&
      nclose(roots[1]!.start, contact, 1e-9),
  );
  const swings: readonly IAutoMovieMotionHumanPreparedLimb[] = base.tracks
    .filter((track) => track.type === "limb")
    .filter((track) => track.input === base.inputs[1]!.name);
  TestValidator.predicate(
    "each ankle midpoint lifts 65 mm along the deck's normal",
    swings.length === 2 &&
      swings.every(({ position }) => {
        const { coefficients, degree, times: keys, width } = position;
        const stride: number = degree + 1;
        const span: number = keys[2]! - keys[1]!;
        function lift(coordinate: number): number {
          const next: number = (width + coordinate) * stride;
          const launch: number = coefficients[coordinate * stride]!;
          const apex: number = coefficients[next]!;
          const arrival: number = coefficients
            .slice(next, next + stride)
            .reduceRight((value, coefficient) => value * span + coefficient, 0);
          return apex - (launch + arrival) / 2;
        }
        return vclose(
          AutoMovieEngineQuaternion.rotateVector(deck.frame.rotation, {
            x: lift(0),
            y: lift(1),
            z: lift(2),
          }),
          { x: 0, y: 0.065, z: 0 },
          1e-9,
        );
      }),
  );

  for (const samples of Object.values(reads)) samples.length = 0;
  const stationary = AutoMovieMotionHumanStep.dock(withFrameReads(true), {
    ...params,
    docking: "stationary",
    cues,
  });
  TestValidator.predicate(
    "the left lead uses the early window and stationary carriers are read once",
    nclose(stationary.base.contacts[0]!.end, 0.18, 1e-9) &&
      nclose(stationary.base.contacts[2]!.end, 0.55, 1e-9) &&
      Object.values(reads).every((samples) => samples.length === 1 && nclose(samples[0]!, offset, 1e-9)),
  );

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const inputs: readonly ((time: number) => IAutoMovieMotionFrameSample)[] =
    motion.inputs.map((input) =>
      AutoMovieMotionHumanFrame.prepareSample(context, input),
    );
  const stance: IAutoMovieMotionHumanEntryState["feet"] = standing.entry.feet;
  const centre: IAutoMovieVector3 = {
    x: (stance.left.ankle.x + stance.right.ankle.x) / 2,
    y: 0,
    z: (stance.left.ankle.z + stance.right.ankle.z) / 2,
  };
  function pose(time: number): IAutoMoviePose {
    return display(
      read(
        time,
        inputs.map((sample) => sample(time)),
        undefined,
        context.entry.posture,
      ),
    );
  }
  function expected(
    side: AutoMovieHumanSide,
    time: number,
    landed: boolean,
  ): IAutoMovieVector3 {
    if (!landed) return { ...oldMarks[side], x: oldMarks[side].x + 0.16 * time };
    const departure: number = Math.max(0, time - contact) ** 2;
    return {
      x: 0.16 * time + 0.2 * departure + stance[side].ankle.x - centre.x,
      y: 0.4 * departure,
      z: landing + stance[side].ankle.z - centre.z,
    };
  }
  for (const time of [
    0,
    0.25,
    0.88,
    1,
    contact,
    settledTime,
    1.82,
    1,
    contact,
    0.25,
  ]) {
    const shown: IAutoMoviePose = pose(time);
    for (const side of sides) {
      const landed: boolean = time >= (side === "right" ? 0.88 : contact);
      TestValidator.predicate(
        `${side} sole follows its bearing surface at ${time} s`,
        vclose(
          sole[side](shown),
          expected(side, time, landed),
          AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
    }
  }
  TestValidator.predicate(
    "each swing lifts its sole over the level gap",
    sole.right(pose(0.62)).y > 0.04 && sole.left(pose(1.37)).y > 0.04,
  );

  const readSourceEnd = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...motion,
    end: contact,
    tracks: motion.tracks.filter(
      (track) => track.type === "root" && track.input === base.inputs[0]!.name,
    ),
  });
  const departing = display(
    readSourceEnd(
      contact,
      inputs.map((sample) => sample(contact)),
      ["root"],
      context.entry.posture,
    ),
  ).root!;
  const arriving = pose(contact).root!;
  TestValidator.predicate(
    "the source endpoint and destination opening give the same world root pose",
    vclose(departing.translation, arriving.translation, 1e-9) &&
      qclose(departing.rotation, arriving.rotation, 1e-12),
  );
  const arrived: IAutoMovieVector3 = arriving.translation;
  const settled = pose(settledTime).root!;
  const elapsed: number = settledTime - contact;
  TestValidator.predicate(
    "the root follows the deck after trailing touchdown",
    vclose(
      settled.translation,
      {
        x: arrived.x + 0.16 * elapsed + 0.2 * elapsed ** 2,
        y: arrived.y + 0.4 * elapsed ** 2,
        z: arrived.z,
      },
      AutoMovieEngineFilmTolerance.SLIP,
    ) && qclose(settled.rotation, arriving.rotation, 1e-12),
  );

  const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanStep.dock(context, {
        ...otherLead,
        to: { ...params.to, surface: "missing" },
      }),
  );
  TestValidator.equals(
    "missing rigid geometry produces a typed refusal",
    [missing?.kind, missing?.axis],
    ["base", "to"],
  );

  /** Record the preparation reads of each independently named carrier. */
  function withFrameReads(rests: boolean): IAutoMovieMotionHumanActionContext {
    return {
      ...context,
      prop(subject: string): IAutoMovieMotionHumanPropReader {
        const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
        return {
          ...reader,
          restsThrough: (film: number): boolean => rests && film <= offset + contact,
          frame(film: number): IAutoMovieRigidTransform {
            reads[subject]!.push(film);
            return rests ? reader.prop.frame : reader.frame(film);
          },
        };
      },
    };
  }

  /** Locate one body socket directly from the displayed skeleton. */
  function place(
    socket: IAutoMovieHumanoidSurfaces.IFrame,
  ): (pose: IAutoMoviePose) => IAutoMovieVector3 {
    const demand = body.poseResolution.prepareBones([socket.bone]);
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const point: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    );
    return (pose: IAutoMoviePose): IAutoMovieVector3 => point(
      demand.map(pose)[index]!,
    );
  }
}
