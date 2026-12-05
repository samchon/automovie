import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

/** Bind a body's solver-contact policy and inclusive release window. */
export function preparePhysicalContactRelease(
  body: IAutoMoviePhysicalSimulationInput.IBody,
): IPhysicalContactRelease | undefined {
  const declared = body.releaseOnContact;
  if (declared === undefined || body.mode.kind === "kinematic") return undefined;
  const policy = declared;
  function matches(
    own: IAutoMovieContactReceipt["a"],
    other: IAutoMovieContactReceipt["a"],
  ): boolean {
    return (
      own.body === body.id &&
      policy.shapes.includes(own.shape) &&
      other.body === policy.otherBody &&
      policy.otherShapes.includes(other.shape)
    );
  }
  return {
    matches: (receipt): boolean =>
      receipt.source === "solver" &&
      (matches(receipt.a, receipt.b) || matches(receipt.b, receipt.a)),
    qualifies: (receipt, sample): boolean => {
      const time: number = sample?.start ?? receipt.start;
      const impulse: number = sample?.impulse ?? receipt.impulse ?? 0;
      const separation: number = sample?.separation ?? receipt.separation;
      return (
        time >= policy.start &&
        time <= policy.end &&
        impulse > 0 &&
        separation <= 0 &&
        (sample?.appliedImpulse?.[receipt.a.body === body.id ? "a" : "b"] ??
          impulse) > 0
      );
    },
  };
}

interface IPhysicalContactRelease {
  matches: (receipt: IAutoMovieContactReceipt) => boolean;
  qualifies: (
    receipt: IAutoMovieContactReceipt,
    sample: IAutoMovieContactReceipt.ISample | undefined,
  ) => boolean;
}
