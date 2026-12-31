import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { MARK } from "./MARK";
import { checkCompilation } from "./checkCompilation";
import { describeLayout } from "./describeLayout";
import { digestText } from "./digestText";
import { headerPlace } from "./headerPlace";
import { readDigest } from "./readDigest";
import { refuseStored } from "./refuseStored";

/**
 * Test the header field by field, then the payload, and read it.
 *
 * The first field that is wrong ends the reading with its own reason. The digest of
 * the header stands before layout and identity, so another program is never taken
 * for a damage.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): field-by-field header validation followed by payload reference checks.
 */
export function readStored(
  bytes: Uint8Array,
  identity: string,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
  const begin: number = headerPlace("end");
  const refuse = (
    kind: "damaged" | "unsupported", place: number, value: number | string, expected: string, reason: string,
  ): IAutoMovieStagingResult<IAutoMovieStagingCompilation> => refuseStored({
    producer: PRODUCER,
    kind,
    segments: ["bytes", place],
    value,
    expected,
    reason,
    fix: kind === "damaged" ? UNDAMAGED : AGAIN,
  });

  if (bytes.length < begin)
    return refuse("damaged", bytes.length, bytes.length, `At least ${begin} bytes`, `The bytes end ${begin - bytes.length} bytes before the end of the header.`);

  const mark: number = headerPlace("mark");
  const found: string = String.fromCharCode(
    ...bytes.subarray(mark, mark + MARK.length),
  );
  if (found !== MARK)
    return refuse("unsupported", mark, found, MARK, "These bytes are no stored motion.");

  const header: number = headerPlace("header");
  const made: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    bytes.subarray(0, header),
  );
  const observed = readDigest(bytes, header);
  if (observed !== made)
    return refuse("damaged", header, observed, made, "The header was changed after it was written.");

  const layout: string = readDigest(bytes, headerPlace("layout"));
  const expectedLayout = describeLayout();
  if (layout !== expectedLayout)
    return refuse("unsupported", headerPlace("layout"), layout, expectedLayout, "The motion was written in another form.");

  const program: string = readDigest(bytes, headerPlace("identity"));
  const expectedProgram = digestText(identity);
  if (program !== expectedProgram)
    return refuse("unsupported", headerPlace("identity"), program, expectedProgram, "The motion was written by another program.");

  const place: number = headerPlace("length");
  const size: number = begin +
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getFloat64(place, true);
  if (size !== bytes.length)
    return refuse("damaged", place, bytes.length, `${size} bytes`, bytes.length < size
      ? `The bytes end ${size - bytes.length} bytes too early.`
      : `There are ${bytes.length - size} bytes too many.`);

  const payload: Uint8Array = bytes.subarray(begin);
  const stated: string = readDigest(bytes, headerPlace("payload"));
  const actual = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  if (actual !== stated)
    return refuse("damaged", begin, actual, stated, `The payload, bytes ${begin} to ${bytes.length}, was changed after it was written.`);

  // A right digest says that nothing changed since this program wrote the bytes. Bytes that
  // something else wrote with a digest of its own end in one of these errors of the decoder.
  try {
    return checkCompilation(
      AutoMovieGeometryPlainContentOperations.decodePlainContent(payload) as IAutoMovieStagingCompilation,
      PRODUCER,
    );
  } catch (error) {
    if (
      !(error instanceof RangeError ||
      error instanceof TypeError ||
      error instanceof SyntaxError)
    )
      throw error;
    return refuse(
      "damaged",
      begin,
      bytes.length,
      "A payload that this program wrote",
      `The payload cannot be read: ${error.message}.`,
    );
  }
}
const PRODUCER: string = "AutoMovieCompilerMotionLoading.load";
const UNDAMAGED: string = "Load an undamaged file, or compile the staging again.";

const AGAIN: string = "Compile the staging again with this program.";
