import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { MARK } from "./MARK";
import { describeLayout } from "./describeLayout";
import { digestText } from "./digestText";
import { headerPlace } from "./headerPlace";
import { measureArrays } from "./measureArrays";
import { refuseStored } from "./refuseStored";
import { writeDigest } from "./writeDigest";

/** Write a checked compilation, or refuse it before memory is taken for it. */
export function writeStored(props: {
  readonly compilation: IAutoMovieStagingCompilation;
  readonly identity: string;
  readonly maximumBytes?: number;
}): IAutoMovieStagingResult<Uint8Array> {
  const { motion, report }: IAutoMovieStagingCompilation = props.compilation;
  const begin: number = headerPlace("end");
  const rawLimit: number | undefined = props.maximumBytes;
  if (
    rawLimit !== undefined &&
    rawLimit !== Infinity &&
    (!Number.isSafeInteger(rawLimit) || rawLimit < 0)
  )
    return refuseStored({
      producer: PRODUCER,
      kind: "range",
      segments: ["maximumBytes"],
      value: rawLimit,
      expected: "A whole number of at least 0 bytes, or Infinity",
      reason: "The byte limit must be a non-negative whole number or Infinity.",
      fix: "Pass a non-negative safe integer byte limit or omit maximumBytes.",
    });
  const limit: number = rawLimit ?? Infinity;
  const exceeds = (
    size: number,
    amount: string,
  ): IAutoMovieStagingResult<Uint8Array> => refuseStored({
    producer: PRODUCER,
    kind: "budget",
    segments: ["maximumBytes"],
    value: size,
    expected: `At most ${limit} bytes`,
    reason: `The motion takes ${amount} bytes.`,
    fix: "Allow more bytes, shorten the motion or store loose parts at longer steps.",
  });
  if (limit < Infinity) {
    const least: number = begin + measureArrays({ motion, report });
    if (least > limit) return exceeds(least, `at least ${least}`);
  }

  let payload: Uint8Array;
  try {
    payload = AutoMovieGeometryPlainContentOperations.encodePlainContent({ motion, report }).bytes;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return refuseStored({
      producer: PRODUCER,
      kind: "unsupported",
      segments: [],
      value: null,
      expected: "A motion and a report of plain values",
      reason: `The compilation holds something that cannot be written: ${error.message}.`,
      fix: "Store the compilation as the compiler gave it.",
    });
  }
  const size: number = begin + payload.length;
  if (size > limit) return exceeds(size, `${size}`);

  const bytes: Uint8Array = new Uint8Array(size);
  for (let i: number = 0; i < MARK.length; ++i)
    bytes[headerPlace("mark") +
    i] = MARK.charCodeAt(i);
  writeDigest(bytes, headerPlace("layout"), describeLayout());
  writeDigest(bytes, headerPlace("identity"), digestText(props.identity));
  new DataView(bytes.buffer).setFloat64(
    headerPlace("length"),
    payload.length,
    true,
  );
  writeDigest(
    bytes,
    headerPlace("payload"),
    AutoMovieGeometryPicture.digestAutoMovieBytes(payload),
  );
  writeDigest(
    bytes,
    headerPlace("header"),
    AutoMovieGeometryPicture.digestAutoMovieBytes(
      bytes.subarray(0, headerPlace("header")),
    ),
  );
  bytes.set(payload, begin);
  return { success: true, value: bytes };
}

const PRODUCER: string = "AutoMovieCompilerMotionStoring.store";
