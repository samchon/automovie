/** The operations of `createAgendaSimulation`, a SimPy port. */
export interface IAgendaSimulation {
  /** The current simulated second. */
  now(): number;

  /** `Environment.timeout`: an event processed `delay` seconds from now. */
  timeout(delay: number): IAgendaSimulation.IEvent;

  /**
   * `Environment.process`: start a process at the current second, after the
   * processes started before it.
   */
  process(generator: Generator<IAgendaSimulation.IEvent, void, unknown>): void;

  /** A `PriorityResource`; `attempt` sees every grant attempt. */
  resource(
    capacity: number,
    attempt: (request: IAgendaSimulation.IRequest) => void,
  ): IAgendaSimulation.IResource;

  /** A `FilterStore` of unbounded capacity. */
  store(): IAgendaSimulation.IStore;

  /** `Environment.run` without `until`: process events until none is left. */
  run(): void;
}

/** Parts of {@link IAgendaSimulation}. */
export namespace IAgendaSimulation {
  /** An event a process yields. */
  export interface IEvent {
    /** The value it resumes a process with. */
    readonly value: unknown;
  }

  /** A resource request. */
  export interface IRequest extends IEvent {
    /** Lower is served first. */
    readonly priority: number;
  }

  /** A priority resource. */
  export interface IResource {
    /** `PriorityResource.request`. */
    request(priority: number): IRequest;

    /** `Resource.release`. */
    release(request: IRequest): IEvent;
  }

  /** A filter store of item ids. */
  export interface IStore {
    /** The stored items, in the order put. */
    readonly items: readonly string[];

    /** `Store.put`. */
    put(item: string): IEvent;

    /** `FilterStore.get`. */
    get(filter: (item: string) => boolean): IEvent;
  }
}
