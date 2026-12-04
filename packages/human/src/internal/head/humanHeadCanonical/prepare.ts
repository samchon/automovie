import { AutoMovieEngineViewCurves, AutoMovieEngineViewLoft } from "@automovie/engine";
import type { IAutoMovieHumanEar, IAutoMovieHumanHeadCanonical, IAutoMovieHumanHeadEarFrame, IAutoMovieHumanHeadEarPlate, IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadNeckLayout, IAutoMovieHumanHeadTape, IAutoMovieHumanNeckConstruction, IAutoMovieHumanNeckSource, IAutoMovieHumanPair, IAutoMovieViewCurves, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanHeadCaliper } from "../../../generation/AutoMovieHumanHeadCaliper";
import { AutoMovieHumanHeadEarFrame } from "../../../generation/AutoMovieHumanHeadEarFrame";
import { AutoMovieHumanHeadEarPlate } from "../../../generation/AutoMovieHumanHeadEarPlate";
import { AutoMovieHumanHeadMassPart } from "../../../generation/AutoMovieHumanHeadMassPart";
import { AutoMovieHumanHeadMassSource } from "../../../generation/AutoMovieHumanHeadMassSource";
import { AutoMovieHumanHeadNeckLayout } from "../../../generation/AutoMovieHumanHeadNeckLayout";
import { AutoMovieHumanHeadTape } from "../../../generation/AutoMovieHumanHeadTape";
import { AutoMovieHumanNeckConstruction } from "../../../generation/AutoMovieHumanNeckConstruction";

export function prepare(
  input: IAutoMovieHumanHeadLayout,
  bottom: number | undefined,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadCanonical.IOfPlaces,
): IAutoMovieHumanHeadCanonical.IPrepared {
  const start: number = performance.now();
  const authored: IAutoMovieHumanHeadNeckLayout.IOutput =
    places?.neckOriginal ??
    AutoMovieHumanHeadNeckLayout.create(
      input,
      bottom,
      AutoMovieHumanHeadMassPart.SPACING,
      places?.tragion,
    );
  if (
    places?.neckOriginal !== undefined &&
    (authored.layout !== input ||
      (authored.definition !== null &&
        authored.definition.input.bottom !== bottom))
  )
    throw new Error(
      "Shared original neck preparation does not own this head layout/bottom",
    );
  const caliperStart: number = performance.now();
  const plan: IAutoMovieHumanHeadLayout = AutoMovieHumanHeadCaliper.close(
    authored.layout,
    bottom,
    places?.faceExponent,
  );
  const caliperDone: number = performance.now();
  const caliperMilliseconds: number = caliperDone - start;
  const attachmentStart: number = performance.now();
  const mass: (power?: number) => IAutoMovieViewPart =
    AutoMovieHumanHeadMassSource.prepare(
      plan,
      {
        spacing: AutoMovieHumanHeadMassPart.SPACING,
        order: AutoMovieHumanHeadMassPart.ORDER,
        samples: AutoMovieHumanHeadMassPart.SAMPLES,
      },
      places?.faceExponent,
      bottom,
    );
  const base: IAutoMovieViewPart = mass(plan.cranialTapePower);
  const curves: IAutoMovieViewCurves.IResult =
    AutoMovieEngineViewCurves.create(base);
  const baseMilliseconds: number = performance.now() - attachmentStart;
  let completed: IAutoMovieHumanHeadCanonical.IOutput | undefined;
  let attempt: IAutoMovieHumanHeadCanonical.IClosureAttempt = Object.freeze({
    success: false,
    type: "unrequested",
  });
  let lower:
    | IPrepareLower
    | undefined;
  let lowerOriginal:
    | IPrepareLowerOriginal
    | undefined;
  function lowerSource(
    placement: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieViewPart {
    if (placement.head.backLevel > plan.nasion)
      throw new Error(
        "Canonical lower interval must stay within the tape-invariant material below nasion",
      );
    if (lowerOriginal !== undefined) {
      if (lowerOriginal.placement !== placement)
        throw new Error(
          "Canonical lower interval belongs to a different immutable placement context",
        );
      return lowerOriginal.part;
    }
    const part: IAutoMovieViewPart = AutoMovieHumanNeckConstruction.define(
      base,
      placement,
    );
    lowerOriginal = { placement, part };
    return part;
  }
  function closed(): IAutoMovieHumanHeadCanonical.IOutput {
    if (completed !== undefined) return completed;
    if (!attempt.success && attempt.type === "failed") throw attempt.error;
    try {
      const earStart: number = performance.now();
      const attachments: [number, number][] = (
        ["left", "right"] as const
      ).map((side: "left" | "right"): [number, number] => {
        const frame: IAutoMovieHumanHeadEarFrame.IFrame =
          AutoMovieHumanHeadEarFrame.of(
            plan,
            base,
            side === "left" ? 1 : -1,
            ears[side],
            places?.ears?.[side],
          );
        const plate: IAutoMovieHumanHeadEarPlate.IOutput =
          AutoMovieHumanHeadEarPlate.of(plan, base, frame, side);
        const point: [number, number, number] = plate.point(
          plate.attachment,
          false,
        );
        return [point[0], point[1]];
      });
      const attachmentMilliseconds: number =
        baseMilliseconds + performance.now() - earStart;
      const tapeStart: number = performance.now();
      const tape: IAutoMovieHumanHeadTape.IResult =
        AutoMovieHumanHeadTape.close(
          plan,
          (
            power: number,
          ): {
            plan: IAutoMovieHumanHeadLayout;
            part: IAutoMovieViewPart;
          } => {
            const changed: IAutoMovieHumanHeadLayout = {
              ...plan,
              cranialTapePower: power,
            };
            return {
              plan: changed,
              part: mass(power),
            };
          },
          attachments,
        );
      completed = {
        tape,
        caliperMilliseconds,
        attachmentMilliseconds,
        tapeMilliseconds: performance.now() - tapeStart,
      };
      attempt = Object.freeze({ success: true });
      return completed;
    } catch (error: unknown) {
      attempt = Object.freeze({ success: false, type: "failed", error });
      throw error;
    }
  }
  return {
    layout: plan,
    preparationMilliseconds: Object.freeze({
      ...authored.milliseconds,
      cranialCaliper: caliperDone - caliperStart,
      massAndGuides: baseMilliseconds,
    }),
    guides: {
      name: base.name,
      axis: base.axis,
      stations: base.stations,
      front: base.front,
      side: base.side,
      ...(base.pole === undefined ? {} : { pole: base.pole }),
    },
    curves,
    closed,
    tapeInvariant: { plan, part: base },
    lowerSource,
    get closureAttempt(): IAutoMovieHumanHeadCanonical.IClosureAttempt {
      return attempt;
    },
    get result(): IAutoMovieHumanHeadCanonical.IOutput | null {
      return completed ?? null;
    },
    lower: (
      placement: IAutoMovieHumanNeckSource.IOutput,
    ): IAutoMovieHumanNeckConstruction.IOutput => {
      if (placement.head.backLevel > plan.nasion)
        throw new Error(
          "Canonical lower interval must stay within the tape-invariant material below nasion",
        );
      if (lower !== undefined) {
        if (lower.placement !== placement)
          throw new Error(
            "Canonical lower interval belongs to a different immutable placement context",
          );
        return lower.value;
      }
      const part: IAutoMovieViewPart = lowerSource(placement);
      const value: IAutoMovieHumanNeckConstruction.IOutput = {
        part,
        loft: AutoMovieEngineViewLoft.create(part),
      };
      lower = { placement, value };
      return value;
    },
  };
}

interface IPrepareLower {
  placement: IAutoMovieHumanNeckSource.IOutput;
  value: IAutoMovieHumanNeckConstruction.IOutput;
}

interface IPrepareLowerOriginal {
  placement: IAutoMovieHumanNeckSource.IOutput;
  part: IAutoMovieViewPart;
}
