import {
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { ISharedStore } from "./ISharedStore";
import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { describeSession } from "./describeSession";
import { generatorInstallation } from "./generatorInstallation";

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
  const providerIdentity: IAutoMovieCompilerDependency = resolveProviderIdentity(
    props.generators,
    props.modelFactories,
    environmentKinds,
  );
  let installation: string | undefined;
  // A kept stage answers for the code of this SDK alone.
  const provided: boolean = props.modelFactories !== undefined ||
    environmentKinds !== undefined || !!props.generators?.length;
  return {
    capacity,
    historyCapacity: Math.min(capacity, CAPACITY),
    ...(props.observe && { observe: props.observe }),
    ...(props.keep && !provided && { keep: props.keep }),
    ...(props.trial && { trial: props.trial }),
    ...(shared && { shared }),
    ...(identity && { codeVersion: (entry: string): string => describeSession(identity(entry)) }),
    ...(props.brands && { brands: props.brands }),
    providerIdentity,
    traces: [],
    recordDepth: 0,
    graphVersion: 0,
    get installation(): string {
      if (installation === undefined)
        installation = shared
          ? shared[SHARED_STORE].identify(
              props.generators,
              props.modelFactories,
              environmentKinds,
            )
          : generatorInstallation(props.generators) ?? "";
      return installation;
    },
    queries: new Map(),
    handles: new WeakSet(),
    verifiedPlain: new WeakMap(),
    immutable: new WeakSet(),
    frozenVerified: new WeakSet(),
    identities: new WeakMap(),
    nextIdentity: 0,
    records: new Map(),
    beside: new Map(),
    kept: new Map(),
    opaqueKept: new Map(),
    partDigests: new Map(),
    keptIds: 0,
    charges: new Map(),
    bytes: 0,
    peak: 0,
    stamps: 0,
    requests: 0,
    editions: { before: 0, present: 0 },
    oldest: 0,
    isEdited: false,
  };
}

/**
 * Compute deterministic cross-process identity for installed session providers.
 *
 * Unversioned generators, `modelFactories` (runtime functions), and
 * `environmentKinds` (`IEnvironmentKind` has no version contract) fail closed
 * (`complete: false, digest: null`).
 */
function resolveProviderIdentity(
  generators: AutoMovieCompiler.IProps["generators"],
  modelFactories: AutoMovieCompiler.IProps["modelFactories"],
  environmentKinds: ReadonlyMap<string, unknown> | undefined,
): IAutoMovieCompilerDependency {
  if (modelFactories !== undefined) return { complete: false, digest: null };
  if (environmentKinds !== undefined && environmentKinds.size > 0)
    return { complete: false, digest: null };
  if (generators === undefined || generators.length === 0)
    return { complete: true, digest: "" };
  const versions: string[] = [];
  for (let i: number = 0; i < generators.length; ++i) {
    const version = generators[i]?.version;
    if (typeof version !== "string" || version.length === 0)
      return { complete: false, digest: null };
    versions.push(version);
  }
  // Hash the captured order once, only for a trace or a portable archive.
  let digest: string | undefined;
  return {
    complete: true,
    get digest(): string {
      digest ??= AutoMovieGeometryPlainContentOperations.digestPlainContent(versions);
      return digest;
    },
  };
}
