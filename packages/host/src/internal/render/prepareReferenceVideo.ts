import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryVideoLog } from "../delivery/IDeliveryVideoLog";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";

/** Keep the first decoder failure as evidence while encoding continues. */
export function prepareReferenceVideo(
  pipe: IFfmpegPipe,
  log: IDeliveryVideoLog,
): {
  readonly failed: boolean;
  /** Whether the reference stream has released this particular buffer. */
  write(bytes: Uint8Array): Promise<boolean>;
  finish(): Promise<Outcome>;
} {
  let failure: Outcome | undefined;
  return {
    get failed(): boolean {
      return failure !== undefined;
    },
    async write(bytes: Uint8Array): Promise<boolean> {
      if (failure) return true;
      try {
        await pipe.write(bytes);
        return true;
      } catch (error) {
        failure = refusedReferenceVideo(error);
        await pipe.abort();
        return false;
      }
    },
    async finish(): Promise<Outcome> {
      if (failure) return failure;
      try {
        await pipe.finish();
        return { success: true, value: log };
      } catch (error) {
        return (failure = refusedReferenceVideo(error));
      }
    },
  };
}

type Outcome = IAutoMovieResult<IDeliveryVideoLog, IAutoMovieDeliveryDecodeError, null>;

/** Report the reference stream that could not be decoded during encoding. */
function refusedReferenceVideo(
  cause: unknown,
): Outcome {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "inspection",
        kind: "delivery-decode",
        severity: "error",
        path: "reference.video",
        value: cause,
        expected: "Complete video reference-decode evidence",
        reason: cause instanceof Error ? cause.message : String(cause),
        fix: "Run the delivery render again with a working reference decoder",
      },
    ],
  };
}
