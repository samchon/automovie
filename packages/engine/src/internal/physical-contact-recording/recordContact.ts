import type {
  IAutoMovieContactReceipt,
  IAutoMovieRecordPhysicalContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IRecordPhysicalContactActual,
} from "./IRecordPhysicalContactActual";
import { blendContactPoints } from "./blendContactPoints";
import { sameContactSide } from "./sameContactSide";
import { scale } from "../vectors/vector3";

export function recordContact(
  left: IAutoMovieContactReceipt["a"],
  right: IAutoMovieContactReceipt["a"],
  aKey: string,
  bKey: string,
  input: Omit<IAutoMovieRecordPhysicalContact.IInput, "a" | "b">,
): IAutoMovieContactReceipt {
  const forward: boolean = aKey < bKey;
  const normal: IAutoMovieVector3 = scale(
    input.normal,
    forward ? 1 : -1,
  );
  const actual: IRecordPhysicalContactActual | undefined = input.appliedImpulse;
  const appliedImpulse: IRecordPhysicalContactActual | undefined =
    actual === undefined
      ? undefined
      : forward
        ? { ...actual }
        : { a: actual.b, b: actual.a };
  const a: IAutoMovieContactReceipt["a"] = forward ? left : right;
  const b: IAutoMovieContactReceipt["a"] = forward ? right : left;
  let receipt: IAutoMovieContactReceipt | undefined = input.active.find(
    (open: IAutoMovieContactReceipt): boolean =>
      sameContactSide(open.a, a) && sameContactSide(open.b, b),
  );
  if (!receipt) {
    const key: string = JSON.stringify(forward ? [aKey, bKey] : [bKey, aKey]);
    receipt = {
      id: `contact:${key}:${input.time}:${input.contacts.length}`,
      source: "solver",
      start: input.time,
      end: input.time,
      a: { ...a },
      b: { ...b },
      point: { ...input.point },
      normal,
      impulse: 0,
      separation: input.separation,
      compression: 0,
      samples: [],
    };
    input.active.push(receipt);
    input.contacts.push(receipt);
  }
  if (!input.found.includes(receipt)) input.found.push(receipt);
  receipt.end = input.time;
  receipt.impulse = (receipt.impulse ?? 0) + input.impulse;
  receipt.separation = Math.min(receipt.separation, input.separation);
  receipt.compression = Math.max(receipt.compression, -input.separation);
  const sample:
    | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
    | undefined = receipt.samples!.at(-1);
  if (sample?.start === input.time) {
    const total: number = sample.impulse + input.impulse;
    if (input.impulse > 0) {
      sample.point = blendContactPoints(
        sample.point, sample.impulse, input.point, input.impulse,
      );
      if (sample.impulse === 0) sample.normal = normal;
    }
    if (sample.appliedImpulse !== undefined || appliedImpulse !== undefined)
      sample.appliedImpulse = {
        a:
          (sample.appliedImpulse?.a ?? sample.impulse) +
          (appliedImpulse?.a ?? input.impulse),
        b:
          (sample.appliedImpulse?.b ?? sample.impulse) +
          (appliedImpulse?.b ?? input.impulse),
      };
    if (appliedImpulse !== undefined) {
      const soft: IAutoMovieContactReceipt.ICompliantSample | undefined =
        sample.compliant;
      if (soft === undefined)
        sample.compliant = {
          point: { ...input.point },
          normal,
          separation: input.separation,
          appliedImpulse,
        };
      else {
        const previous: number = soft.appliedImpulse.a + soft.appliedImpulse.b;
        const added: number = appliedImpulse.a + appliedImpulse.b;
        if (added > 0) {
          soft.point = blendContactPoints(soft.point, previous, input.point, added);
          if (previous === 0) soft.normal = normal;
        }
        soft.separation = Math.min(soft.separation, input.separation);
        soft.appliedImpulse.a += appliedImpulse.a;
        soft.appliedImpulse.b += appliedImpulse.b;
      }
    }
    sample.impulse = total;
    sample.separation = Math.min(sample.separation, input.separation);
    sample.compression = Math.max(sample.compression, -input.separation);
  } else
    receipt.samples!.push({
      start: input.time,
      end: input.time + input.dt,
      impulse: input.impulse,
      ...(appliedImpulse === undefined
        ? {}
        : {
            appliedImpulse: { ...appliedImpulse },
            compliant: {
              appliedImpulse,
              point: { ...input.point },
              normal: { ...normal },
              separation: input.separation,
            },
          }),
      point: { ...input.point },
      normal,
      separation: input.separation,
      compression: Math.max(0, -input.separation),
    });
  return receipt;
}
