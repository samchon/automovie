import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";

/**
 * Hold contacts along their normal at the depth to which they go in. The second frame lies that far on
 * the inner side of the first one.
 *
 * @param sunk Metres for each contact, by `addressKey`.
 * @returns The same object where none goes in.
 */
export function holdSunk(
  timed: ITimed,
  sunk: ReadonlyMap<string, number>,
): ITimed {
  if (sunk.size === 0) return timed;
  const { staging } = timed;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one) => {
        const depth: number | undefined = sunk.get(addressKey(one.address));
        return depth === undefined || one.statement.type !== "relation"
          ? one
          : {
              ...one,
              statement: {
                ...one.statement,
                hold: {
                  ...one.statement.hold,
                  y: { type: "held", value: -depth },
                },
              },
            };
      }),
    },
  };
}
