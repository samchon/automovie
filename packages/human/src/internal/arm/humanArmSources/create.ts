import type { IAutoMovieHumanArmFrame, IAutoMovieHumanArmHandControls, IAutoMovieHumanArmSources, IAutoMovieHumanArmWalk, IAutoMovieHumanBodyLane, IAutoMovieHumanBodyMeasures, IAutoMovieHumanDigitWalk, IAutoMovieHumanHandBones, IAutoMovieHumanHandParent, IAutoMovieHumanSourceDefinition, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieHumanArmFrame } from "../../../generation/AutoMovieHumanArmFrame";
import { AutoMovieHumanArmHandControls } from "../../../generation/AutoMovieHumanArmHandControls";
import { AutoMovieHumanArmInterim } from "../../../generation/AutoMovieHumanArmInterim";
import { AutoMovieHumanArmWalk } from "../../../generation/AutoMovieHumanArmWalk";
import { AutoMovieHumanDigitInterim } from "../../../generation/AutoMovieHumanDigitInterim";
import { AutoMovieHumanDigitWalk } from "../../../generation/AutoMovieHumanDigitWalk";
import { AutoMovieHumanHandAttachment } from "../../../generation/AutoMovieHumanHandAttachment";
import { AutoMovieHumanHandParent } from "../../../generation/AutoMovieHumanHandParent";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";
import { AutoMovieHumanTrunkRows } from "../../../generation/AutoMovieHumanTrunkRows";

import { FINGERS } from "./FINGERS";

export function create(
  input: IAutoMovieHumanArmSources.IInput,
): IAutoMovieHumanArmSources.IOutput {
  const side: IAutoMovieHumanArmSources.IInput["side"] = input.side;
  const measures: IAutoMovieHumanBodyMeasures = input.measures;
  const {
    shoulder,
    elbow,
    wrist,
  }: IAutoMovieHumanArmSources.IInput["rest"]["bones"] = input.rest.bones;
  const hand: IAutoMovieHumanHandBones.IOutput = input.rest.hand;
  const knuckle: Vec3 = hand.knuckle;
  const crease: Vec3 = hand.crease;

  // The arm and palm's sites from the person's tapes.
  const humerus: number = Math.hypot(
    ...shoulder.map((value: number, c: number): number => value - elbow[c]!),
  );
  const arm: IAutoMovieHumanArmWalk.ISiteLaw[] =
    AutoMovieHumanArmInterim.sites(
      side,
      input.arms,
      elbow,
      wrist,
      {
        projection: input.rest.projection,
        humerus,
      },
      true,
      hand.radialCenter,
    );
  function depth(site: string): number {
    const s: IAutoMovieHumanArmWalk.ISiteLaw | undefined = arm.find(
      (l: IAutoMovieHumanArmWalk.ISiteLaw): boolean => l.site === site,
    );
    if (s === undefined)
      throw new Error(`The ${side} arm lacks its sided ${site} source law`);
    return s.edges[0] - s.edges[2];
  }
  const palm: IAutoMovieHumanArmWalk.ISiteLaw = arm.find(
    (site: IAutoMovieHumanArmWalk.ISiteLaw): boolean =>
      site.site === "knuckles",
  )!;
  const palmDepth: number = palm.edges[1] - palm.edges[3];

  // The common chart is skeletal geometry only. Its local palm controls
  // close no upper-arm tape or bideltoid constraint for a digit request.
  const frame: () => IAutoMovieHumanArmFrame.IOutput =
    AutoMovieHumanSiteViewPart.lazy((): IAutoMovieHumanArmFrame.IOutput => {
      const value: IAutoMovieResult<IAutoMovieHumanArmFrame.IOutput> =
        AutoMovieHumanArmFrame.create({
          name: `arm.${side}`,
          bones: { shoulder, elbow, wrist },
          knuckle,
          reach: palmDepth / 2,
          sites: arm,
          joints: { elbow: depth("elbow"), wrist: depth("wrist") },
          gap: AutoMovieHumanTrunkRows.MAX_GAP,
          crease,
          radial: hand.frame.across,
          order: AutoMovieHumanArmWalk.ORDER,
        });
      if (!value.success) throw new Error(value.reason);
      return value.value;
    });
  const shared: () => IAutoMovieHumanArmHandControls.IOutput =
    AutoMovieHumanSiteViewPart.lazy(
      (): IAutoMovieHumanArmHandControls.IOutput =>
        AutoMovieHumanArmHandControls.create(frame()),
    );

  const armControls: () => IAutoMovieHumanArmWalk.IPrepared =
    AutoMovieHumanSiteViewPart.lazy((): IAutoMovieHumanArmWalk.IPrepared =>
      AutoMovieHumanArmWalk.prepare(
        `arm.${side}`,
        { shoulder, elbow, wrist },
        knuckle,
        palmDepth / 2,
        arm,
        { elbow: depth("elbow"), wrist: depth("wrist") },
        AutoMovieHumanTrunkRows.MAX_GAP,
        crease,
        hand.frame.across,
        {
          breadth: input.arms.bideltoid,
          lateral: Math.abs(shoulder[2]),
          humerus,
        },
        { frame: frame(), hand: shared() },
      ),
    );
  const armDefinition: () => IAutoMovieHumanSourceDefinition =
    AutoMovieHumanSiteViewPart.lazy((): IAutoMovieHumanSourceDefinition =>
      AutoMovieHumanSiteDefinition.publish(armControls()),
    );
  const handParent: () => IAutoMovieHumanHandParent.IOutput =
    AutoMovieHumanSiteViewPart.lazy((): IAutoMovieHumanHandParent.IOutput =>
      AutoMovieHumanHandParent.fromControls(shared().hand),
    );
  function branch(
    walk: IAutoMovieHumanDigitWalk.IInput,
  ): IAutoMovieHumanBodyLane.IDigit {
    const digit: IAutoMovieHumanDigitWalk.IInput =
      AutoMovieHumanHandAttachment.attach(handParent(), walk);
    return {
      type: "digit",
      digit,
      definition: AutoMovieHumanDigitWalk.define(digit),
      fold: {
        search: { phi: 0, from: 0, to: 0.5 },
        radius: walk.law("base").breadth / 2,
      },
    };
  }

  // The source hand owns these material directions. A cross product of
  // unequal metacarpals and an already flexed middle phalanx would
  // reconstruct a different frame and then lend it to every digit.
  const handLength: number =
    (side === "left" ? input.arms.left : input.arms.right).length /
    input.scale;
  function finger(
    f: "Index" | "Middle" | "Ring" | "Little",
    digit: 2 | 3 | 4 | 5,
  ): IAutoMovieHumanBodyLane.IDigit {
    const source: IAutoMovieHumanHandBones.IDigit = hand.fingers[f];
    return branch(
      AutoMovieHumanDigitInterim.finger(
        `finger.${side}.${f.toLowerCase()}`,
        source.centres,
        source.dorsal,
        measures.sex,
        handLength,
        digit,
        input.scale,
      ),
    );
  }
  const digits: Map<string, () => IAutoMovieHumanBodyLane.IDigit> = new Map(
    FINGERS.map(
      (
        f: "Index" | "Middle" | "Ring" | "Little",
        k: number,
      ): [string, () => IAutoMovieHumanBodyLane.IDigit] => [
        `finger.${side}.${f.toLowerCase()}`,
        AutoMovieHumanSiteViewPart.lazy(
          (): IAutoMovieHumanBodyLane.IDigit =>
            finger(f, (k + 2) as 2 | 3 | 4 | 5),
        ),
      ],
    ),
  );
  digits.set(
    `thumb.${side}`,
    AutoMovieHumanSiteViewPart.lazy((): IAutoMovieHumanBodyLane.IDigit =>
      branch(
        AutoMovieHumanDigitInterim.finger(
          `thumb.${side}`,
          hand.thumb.centres,
          hand.thumb.dorsal,
          measures.sex,
          handLength,
          1,
          input.scale,
        ),
      ),
    ),
  );

  return {
    definition: armDefinition,
    arm: (): Omit<IAutoMovieHumanBodyLane.ISide["arm"], "trunk"> => ({
      definition: armDefinition(),
      bones: { shoulder, elbow, wrist },
      knuckle,
      crease,
      radial: hand.frame.across,
      reach: palmDepth / 2,
      measuring: {
        breadth: input.arms.bideltoid,
        lateral: Math.abs(shoulder[2]),
        humerus,
      },
      sites: arm,
      joints: { elbow: depth("elbow"), wrist: depth("wrist") },
    }),
    digitNames: [...digits.keys()],
    digit(part: string): IAutoMovieHumanBodyLane.IDigit | undefined {
      return digits.get(part)?.();
    },
    fingers: (): IAutoMovieHumanBodyLane.IDigit[] =>
      [...digits.values()].map(
        (
          read: () => IAutoMovieHumanBodyLane.IDigit,
        ): IAutoMovieHumanBodyLane.IDigit => read(),
      ),
  };
}

/*
 * Original calibration-mm vector.
 */
type Vec3 = [number, number, number];
