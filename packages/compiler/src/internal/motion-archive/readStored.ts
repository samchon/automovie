import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";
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
 * @reference google-deepmind/mujoco da8449a12f4ced1b41fbb8418b863ef437037957 (Apache-2.0),
 *   `src/engine/engine_io.c`, `mj_loadModelBuffer` and `mj_validateReferences`. The
 *   method is taken: the header field by field, then every number that points somewhere.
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
  if (readDigest(bytes, header) !== made)
    return refuse("damaged", header, readDigest(bytes, header), made, "The header was changed after it was written.");

  const layout: string = readDigest(bytes, headerPlace("layout"));
  if (layout !== describeLayout())
    return refuse("unsupported", headerPlace("layout"), layout, describeLayout(), "The motion was written in another form.");

  const program: string = readDigest(bytes, headerPlace("identity"));
  if (program !== digestText(identity))
    return refuse("unsupported", headerPlace("identity"), program, digestText(identity), "The motion was written by another program.");

  const place: number = headerPlace("length");
  const size: number = begin +
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getFloat64(place, true);
  if (size !== bytes.length)
    return refuse("damaged", place, bytes.length, `${size} bytes`, bytes.length < size
      ? `The bytes end ${size - bytes.length} bytes too early.`
      : `There are ${bytes.length - size} bytes too many.`);

  const payload: Uint8Array = bytes.subarray(begin);
  const stated: string = readDigest(bytes, headerPlace("payload"));
  if (AutoMovieGeometryPicture.digestAutoMovieBytes(payload) !== stated)
    return refuse("damaged", begin, AutoMovieGeometryPicture.digestAutoMovieBytes(payload), stated, `The payload, bytes ${begin} to ${bytes.length}, was changed after it was written.`);

  // A right digest says that nothing changed since it was made. Bytes that were changed
  // before that end in one of these three errors, in the decoder or where the check
  // meets a field that is not there.
  try {
    return checkCompilation(
      Plain.decodePlainContent(payload) as IAutoMovieStagingCompilation,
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
