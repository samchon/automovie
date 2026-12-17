import type { IAgendaSimulation } from "./IAgendaSimulation";

/**
 * A discrete-event simulation ported from SimPy (MIT; gitlab.com/team-simpy/simpy,
 * commit f43816490c6f76f336ad6e457d3cab9f386894af): the event queue of
 * `Environment.schedule` and `Environment.step` in `src/simpy/core.py`, the
 * `Event`, `Timeout`, `Initialize` and `Process._resume` of
 * `src/simpy/events.py`, the `_trigger_put` and `_trigger_get` loops of
 * `BaseResource` in `src/simpy/resources/base.py`, `Resource._do_put`,
 * `Resource._do_get`, `PriorityRequest`, `SortedQueue` and `PriorityResource`
 * of `src/simpy/resources/resource.py`, and `Store._do_put` and
 * `FilterStore._do_get` of `src/simpy/resources/store.py`.
 *
 * - The queue pops events by (time, priority, event id): `URGENT` 0 before
 *   `NORMAL` 1, then the order they were scheduled.
 * - A process resumes its generator with each yielded event's value, and goes on
 *   at once past an event already processed.
 * - A resource grants the head of its request queue while it has fewer users
 *   than its capacity, one request per trigger, so a waiting head blocks those
 *   behind it. Requests are ordered by (priority, request time, not preempt),
 *   stably. A release removes its user and triggers the queue when processed.
 * - A filter store gives the first stored item a getter's filter accepts, and
 *   tries every waiting getter in issue order.
 */
export function createAgendaSimulation(): IAgendaSimulation {
  const env: Environment = new Environment();
  return {
    now: (): number => env.now,
    timeout: (delay: number): IAgendaSimulation.IEvent => {
      const event: AgendaEvent = new AgendaEvent(env);
      event.triggered = true;
      env.schedule(event, NORMAL, delay);
      return event;
    },
    process: (generator: Generator<IAgendaSimulation.IEvent, void, unknown>): void => {
      const resume = (event: AgendaEvent): void => {
        let value: unknown = event.value;
        for (;;) {
          const next: IteratorResult<IAgendaSimulation.IEvent, void> = generator.next(value);
          if (next.done === true) return;
          const yielded: AgendaEvent = next.value as AgendaEvent;
          if (yielded.callbacks !== null) {
            yielded.callbacks.push(resume);
            return;
          }
          value = yielded.value;
        }
      };
      const start: AgendaEvent = new AgendaEvent(env);
      start.triggered = true;
      start.callbacks!.push(resume);
      env.schedule(start, URGENT, 0);
    },
    resource: (
      capacity: number,
      attempt: (request: IAgendaSimulation.IRequest) => void,
    ): IAgendaSimulation.IResource => new AgendaResource(env, capacity, attempt),
    store: (): IAgendaSimulation.IStore => new AgendaStore(env),
    run: (): void => {
      while (env.size() !== 0) env.step();
    },
  };
}

/** `events.URGENT`. */
const URGENT: number = 0;

/** `events.NORMAL`. */
const NORMAL: number = 1;

/** `core.Environment`: the clock and the event heap. */
class Environment {
  public now: number = 0;
  private eid: number = 0;
  private readonly heap: [number, number, number, AgendaEvent][] = [];

  /** `Environment.schedule`. */
  public schedule(event: AgendaEvent, priority: number, delay: number): void {
    if (!(delay >= 0)) throw new Error(`Negative delay ${delay}`);
    const entry: [number, number, number, AgendaEvent] = [this.now + delay, priority, this.eid++, event];
    const heap = this.heap;
    heap.push(entry);
    let at: number = heap.length - 1;
    while (at > 0) {
      const parent: number = (at - 1) >> 1;
      if (!earlier(heap[at]!, heap[parent]!)) break;
      [heap[at], heap[parent]] = [heap[parent]!, heap[at]!];
      at = parent;
    }
  }

  /** `Environment.step`. */
  public step(): void {
    const heap = this.heap;
    const top: [number, number, number, AgendaEvent] = heap[0]!;
    const last: [number, number, number, AgendaEvent] = heap.pop()!;
    if (heap.length !== 0) {
      heap[0] = last;
      let at: number = 0;
      for (;;) {
        const left: number = at * 2 + 1;
        const right: number = left + 1;
        let least: number = at;
        if (left < heap.length && earlier(heap[left]!, heap[least]!)) least = left;
        if (right < heap.length && earlier(heap[right]!, heap[least]!)) least = right;
        if (least === at) break;
        [heap[at], heap[least]] = [heap[least]!, heap[at]!];
        at = least;
      }
    }
    this.now = top[0];
    const event: AgendaEvent = top[3];
    const callbacks: ((event: AgendaEvent) => void)[] = event.callbacks!;
    event.callbacks = null;
    for (const callback of callbacks) callback(event);
  }

  /** Events waiting in the queue. */
  public size(): number {
    return this.heap.length;
  }
}

/** Heap order: time, then priority, then event id. */
function earlier(
  a: readonly [number, number, number, AgendaEvent],
  b: readonly [number, number, number, AgendaEvent],
): boolean {
  if (a[0] !== b[0]) return a[0] < b[0];
  if (a[1] !== b[1]) return a[1] < b[1];
  return a[2] < b[2];
}

/** `events.Event`. */
class AgendaEvent implements IAgendaSimulation.IEvent {
  /** Callbacks run when processed; `null` once processed. */
  public callbacks: ((event: AgendaEvent) => void)[] | null = [];
  /** Whether the event has been triggered. */
  public triggered: boolean = false;
  /** The value it resumes a process with. */
  public value: unknown = undefined;

  public constructor(protected readonly env: Environment) {}

  /** `Event.succeed`. */
  public succeed(value?: unknown): void {
    if (this.triggered) throw new Error("The event has already been triggered");
    this.triggered = true;
    this.value = value;
    this.env.schedule(this, NORMAL, 0);
  }
}

/** `resource.PriorityRequest`. */
class AgendaRequest extends AgendaEvent implements IAgendaSimulation.IRequest {
  /** `(priority, time, not preempt)`, with preempt always true. */
  public readonly key: readonly [number, number];

  public constructor(env: Environment, public readonly priority: number) {
    super(env);
    this.key = [priority, env.now];
  }
}

/** `resource.PriorityResource` without preemption. */
class AgendaResource implements IAgendaSimulation.IResource {
  /** The granted requests. */
  public readonly users: AgendaRequest[] = [];
  private readonly puts: AgendaRequest[] = [];
  private readonly gets: (AgendaEvent & { request?: AgendaRequest })[] = [];

  public constructor(
    private readonly env: Environment,
    public readonly capacity: number,
    private readonly attempt: (request: IAgendaSimulation.IRequest) => void,
  ) {}

  /** `PriorityResource.request`: queue in key order, then trigger the queue. */
  public request(priority: number): AgendaRequest {
    const request: AgendaRequest = new AgendaRequest(this.env, priority);
    this.puts.push(request);
    // `SortedQueue.append` sorts by key; Array.prototype.sort is stable.
    this.puts.sort(
      (a: AgendaRequest, b: AgendaRequest): number =>
        a.key[0] - b.key[0] || a.key[1] - b.key[1],
    );
    request.callbacks!.push((): void => this.triggerGet());
    this.triggerPut();
    return request;
  }

  /** `Resource.release`. */
  public release(request: IAgendaSimulation.IRequest): AgendaEvent {
    const release: AgendaEvent & { request?: AgendaRequest } = new AgendaEvent(this.env);
    release.request = request as AgendaRequest;
    this.gets.push(release);
    release.callbacks!.push((): void => this.triggerPut());
    this.triggerGet();
    return release;
  }

  /** `BaseResource._trigger_put` with `Resource._do_put`, which returns `None`. */
  private triggerPut(): void {
    let index: number = 0;
    while (index < this.puts.length) {
      const request: AgendaRequest = this.puts[index]!;
      this.attempt(request);
      if (this.users.length < this.capacity) {
        this.users.push(request);
        request.succeed();
      }
      if (!request.triggered) ++index;
      else this.puts.splice(index, 1);
      break;
    }
  }

  /** `BaseResource._trigger_get` with `Resource._do_get`. */
  private triggerGet(): void {
    let index: number = 0;
    while (index < this.gets.length) {
      const release: AgendaEvent & { request?: AgendaRequest } = this.gets[index]!;
      const user: number = this.users.indexOf(release.request!);
      if (user !== -1) this.users.splice(user, 1);
      release.succeed();
      if (!release.triggered) ++index;
      else this.gets.splice(index, 1);
      break;
    }
  }
}

/** `store.FilterStore` of unbounded capacity. */
class AgendaStore implements IAgendaSimulation.IStore {
  /** The stored items, in the order put. */
  public readonly items: string[] = [];
  private readonly puts: (AgendaEvent & { item?: string })[] = [];
  private readonly gets: (AgendaEvent & { filter?: (item: string) => boolean })[] = [];

  public constructor(private readonly env: Environment) {}

  /** `Store.put`. */
  public put(item: string): AgendaEvent {
    const put: AgendaEvent & { item?: string } = new AgendaEvent(this.env);
    put.item = item;
    this.puts.push(put);
    put.callbacks!.push((): void => this.triggerGet());
    this.triggerPut();
    return put;
  }

  /** `FilterStore.get`. */
  public get(filter: (item: string) => boolean): AgendaEvent {
    const get: AgendaEvent & { filter?: (item: string) => boolean } = new AgendaEvent(this.env);
    get.filter = filter;
    this.gets.push(get);
    get.callbacks!.push((): void => this.triggerPut());
    this.triggerGet();
    return get;
  }

  /** `BaseResource._trigger_put` with `Store._do_put`, which returns `None`. */
  private triggerPut(): void {
    let index: number = 0;
    while (index < this.puts.length) {
      const put: AgendaEvent & { item?: string } = this.puts[index]!;
      this.items.push(put.item!);
      put.succeed();
      if (!put.triggered) ++index;
      else this.puts.splice(index, 1);
      break;
    }
  }

  /** `BaseResource._trigger_get` with `FilterStore._do_get`, which returns `True`. */
  private triggerGet(): void {
    let index: number = 0;
    while (index < this.gets.length) {
      const get: AgendaEvent & { filter?: (item: string) => boolean } = this.gets[index]!;
      const found: number = this.items.findIndex(get.filter!);
      if (found !== -1) {
        const [item] = this.items.splice(found, 1);
        get.succeed(item);
      }
      if (!get.triggered) ++index;
      else this.gets.splice(index, 1);
    }
  }
}
