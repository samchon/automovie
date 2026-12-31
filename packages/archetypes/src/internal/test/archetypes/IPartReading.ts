import type { IPartFixture } from "./IPartFixture";

/** What a test reads of one admitted part, metres, degrees and kilograms. */
export interface IPartReading {
  /** Where a public port stands, at rest without a state. */
  readonly port: (port: string, state?: Readonly<Record<string, number>>) => IPartFixture.IPort;

  /** Assert where a port stands at rest and where its `+Y` points. */
  readonly stands: (port: string, at: IPartFixture.Triple, out?: IPartFixture.Triple) => void;

  /** Assert how far a port goes from rest to a state of the controls. */
  readonly shifts: (
    port: string,
    state: Readonly<Record<string, number>>,
    by: IPartFixture.Triple,
  ) => void;

  /** The value of a control that follows another. */
  readonly follows: (follower: string, leader: string, value: number) => number;

  /** Assert that each state exceeds a stated or coupled range of its controls. */
  readonly refuses: (...states: readonly Readonly<Record<string, number>>[]) => void;

  /** Assert that the named controls are absent from the public model. */
  readonly omits: (...controls: readonly string[]) => void;

  /** Assert that a follower is public but cannot be commanded directly. */
  readonly rejectsDrive: (...states: readonly Readonly<Record<string, number>>[]) => void;

  /** Assert that each state stands by itself, but that no move from the first one leads to it. */
  readonly locks: (
    from: Readonly<Record<string, number>>,
    ...states: readonly Readonly<Record<string, number>>[]
  ) => void;

  /** Assert the bounds at rest. */
  readonly spans: (low: IPartFixture.Triple, high: IPartFixture.Triple) => void;

  readonly weigh: () => IPartFixture.IWeight;

  /** Ids of every site in alphabetical order. */
  readonly sites: () => readonly string[];
}
