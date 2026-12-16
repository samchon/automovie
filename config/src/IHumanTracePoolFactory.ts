/**
 * In-memory preparation benchmark boundary. Both packages check their adapters
 * against this shape. The host transports opaque piece replies, which the
 * consuming package must validate before passing them into its preparation API.
 */
export interface IHumanTracePoolFactory<
  Dispatch extends IHumanTracePoolFactory.IDispatch,
  Contact extends IHumanTracePoolFactory.IContact,
> {
  (
    requested: number,
    traced: boolean,
    fallback: () => Dispatch,
  ): {
    /**
     * @minimum 0
     * @maximum 8
     * @multipleOf 1
     */
    readonly workerCount: number;
    readonly profile: {
      readonly truncated: boolean;
      readonly joinsTruncated: boolean;
    } | undefined;
    open(script: string): Promise<IHumanTracePoolFactory.IPool<Contact>>;
  };
}

/** Shared test-only protocol. Each owner supplies its own geometry types. */
export namespace IHumanTracePoolFactory {
  /** Angle requested from a prepared contact job. */
  export interface IRequest {
    /**
     * @minimum 0
     * @multipleOf 1
     */
    readonly jobIndex: number;
    readonly angle: number;
  }

  /** Sorted mesh vertices and the associated displacement vectors. */
  export interface ISample {
    readonly vertices: Int32Array;
    readonly shifts: Float64Array;
  }

  /** Pure operations on the worker. */
  export interface IDispatch {
    realizePiece?(task: unknown): unknown;
    fitRegions(input: unknown, checkpoint?: () => void): unknown[];
    initBake(context: unknown): void;
    sampleWave(requests: readonly IRequest[], checkpoint?: () => void): ISample[];
    clearBake(): void;
  }

  /** Synchronous caller operations, including the optional overlap hooks. */
  export interface IContact {
    fitRegions(input: unknown, during?: (pending?: () => boolean) => void): unknown[];
    withBakeContext<T>(
      context: unknown,
      run: (sample: (requests: readonly IRequest[]) => ISample[]) => T,
      during?: (pending: () => boolean) => void,
    ): T;
  }

  /** Sessions preserve the caller's return value and piece order. */
  export interface IPool<Contact extends IContact> {
    /**
     * @minimum 0
     * @maximum 8
     * @multipleOf 1
     */
    readonly workerCount: number;
    prepare?(): void;
    runPieces?<T>(tasks: readonly unknown[], body: () => T): [T, unknown[]];
    runContact<T>(run: (contact: Contact) => T): T;
    close(): Promise<void>;
  }
}
