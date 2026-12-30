import { hypotBinary64 } from "../binary64/binary64Operations";
import { cross } from "../vectors/tuple3/cross";

/** Select the reference by the sine to Z before forming the chosen cross. */
export function proceduralAcross(
  along: [number, number, number],
): [number, number, number] {
  const sine: number = hypotBinary64(along[0], along[1]);
  const useX: boolean = sine < 1e-6;
  const across: [number, number, number] = cross(
    along,
    useX ? [1, 0, 0] : [0, 0, 1],
  );
  const length: number = useX ? hypotBinary64(...across) : sine;
  across[0] /= length;
  across[1] /= length;
  across[2] /= length;
  return across;
}
