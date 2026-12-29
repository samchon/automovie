import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { ISharedStore } from "./ISharedStore";
import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";

/**
 * What the answers of a session may take, 1 GiB, when its caller states nothing. An answer goes with its owner,
 * so this meets only a caller that asks one edition for ever new inputs. The default heap of a 64-bit engine holds
 * 2 GiB or more. Half of that is left for the request that runs, during which nothing is dropped, and for what
 * the caller holds. It decides how often an answer is made again, and never what it is.
 */
const CAPACITY: number = 1_073_741_824;

/** Make the empty store of a session. */
export function createStore(props: AutoMovieCompiler.IProps): IStore {
  const capacity: number = props.capacity ?? CAPACITY;
  if (
    capacity < 0 ||
    (capacity !== Infinity &&
    !Number.isSafeInteger(capacity))
  )
    throw new RangeError("Expected a nonnegative byte capacity");
  const shared: ISharedStore | undefined =
    props.shared !== undefined && SHARED_STORE in props.shared
      ? (props.shared as ISharedStore)
      : undefined;
  if (props.shared !== undefined && shared === undefined)
    throw new TypeError("Expected a shared store created by AutoMovieCompiler.createSharedStore");
  const { identity } = props;
  const environmentKinds =
    props.environmentKinds !== undefined && props.environmentKinds.size > 0
      ? new Map(props.environmentKinds)
      : undefined;
  let installation: string | undefined;
  return {
    capacity,
    ...(props.observe && { observe: props.observe }),
    ...(shared && { shared }),
    ...(identity && { codeVersion: (entry: string): string => identity(entry).compilerDigest }),
    ...(props.brands && { brands: props.brands }),
    get installation(): string {
      if (installation === undefined)
        installation = shared
          ? shared[SHARED_STORE].identify(
              props.generators,
              props.modelFactories,
              environmentKinds,
            )
          : "";
      return installation;
    },
    queries: new Map(),
    handles: new WeakSet(),
    verifiedPlain: new WeakMap(),
    immutable: new WeakSet(),
    identities: new WeakMap(),
    nextIdentity: 0,
    records: new Map(),
    beside: new Map(),
    kept: new Map(),
    partDigests: new Map(),
    keptIds: 0,
    charges: new Map(),
    bytes: 0,
    peak: 0,
    stamps: 0,
    requests: 0,
    editions: { before: 0, present: 0 },
    isEdited: false,
  };
}
