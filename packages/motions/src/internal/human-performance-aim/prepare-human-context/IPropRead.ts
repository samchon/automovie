/** Summary of one prop reader's access pattern during placement. */
export interface IPropRead {
  /** Prop subject id. */
  readonly subject: string;

  /** Latest film second read via frame, snapshot, or site readers (`-Infinity` if unread). */
  maxFrameTime: number;

  /** Latest film second read via custody/state/launch readers (`-Infinity` if unread). */
  maxStateTime: number;

  /** Whether a flight, rest-window, or non-instantaneous query was invoked. */
  dynamic: boolean;

  /** Checks that admit the curves without contributing numerical inputs to them. */
  admissions?: (() => boolean)[];
}
