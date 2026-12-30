import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";

interface IStreamFlight {
  readonly pull: number;
  readonly gravityPower: number;
  readonly fall: number;
  readonly fallPower: number;
  readonly down: number;
  readonly speedPower: number;
  readonly time: number;
  readonly timePower: number;
}

/** Solve F = dT + |g|T²/2 with separate units for distance, time and speed. */
export function streamFlight(
  gx: number, gy: number, gz: number, falls: number,
  dot: bigint, dotPower: number,
): IStreamFlight {
  // Even exponents keep the scale of the free-fall speed an integer power.
  const gravityPower: number = 2 * Math.floor(ceilLog2Binary64(
    Math.max(Math.abs(gx), Math.abs(gy), Math.abs(gz)),
  ) / 2);
  const fallPower: number = 2 * Math.floor(ceilLog2Binary64(falls) / 2);
  const pull: number = hypotBinary64(
    scaleByPowerOfTwo(gx, -gravityPower),
    scaleByPowerOfTwo(gy, -gravityPower),
    scaleByPowerOfTwo(gz, -gravityPower),
  );
  const fall: number = scaleByPowerOfTwo(falls, -fallPower);
  const freePower: number = (gravityPower + fallPower) / 2;
  if (dot === 0n) return {
    pull, gravityPower, fall, fallPower, down: 0, speedPower: freePower,
    time: Math.sqrt(fall) / Math.sqrt(pull) * Math.SQRT2,
    timePower: (fallPower - gravityPower) / 2,
  };
  const magnitude: bigint = dot < 0n ? -dot : dot;
  const speedPower: number = Math.max(
    freePower, magnitude.toString(2).length - 1 + dotPower - gravityPower,
  );
  // The projection comes from the same exact dot product as chord selection.
  const projected: number = roundDyadicQuotient(
    { significand: magnitude, exponent: dotPower - gravityPower - speedPower },
    decomposeFiniteBinary64(pull),
  );
  const down: number = dot < 0n ? -projected : projected;
  const half: number = freePower - speedPower < -1075 ? 0 :
    scaleByPowerOfTwo(Math.sqrt(pull * fall * 0.5), freePower - speedPower);
  const final: number = hypotBinary64(down * 0.5, half);
  return {
    pull, gravityPower, fall, fallPower, down, speedPower,
    time: dot > 0n ? fall / (down * 0.5 + final) : (2 * final - down) / pull,
    timePower: dot > 0n ? fallPower - speedPower : speedPower - gravityPower,
  };
}
