/**
 * The playback of a page that shows a film, which the page declares on its
 * window as {@link IAutoMoviePlayback.IHost} says.
 *
 * It lets a program play and time the film without knowing the page's controls,
 * its language or its layout. `duration`, `currentTime`, `paused`, `play` and
 * `pause` mean what they mean on an `HTMLMediaElement`, and a shown frame has
 * the two times of `requestVideoFrameCallback`.
 */
export interface IAutoMoviePlayback {
  /** Length of the film in seconds, zero until it is ready. */
  readonly duration: number;

  /** The film second shown. Setting it seeks. */
  currentTime: number;

  /** Whether the film stands. */
  readonly paused: boolean;

  /** Pixels of a delivered frame. Read it once `ready` resolves. */
  readonly size: IAutoMoviePlayback.ISize;

  /** Frames of the film in a second. Read it once `ready` resolves. */
  readonly frameRate: number;

  /**
   * Resolves when the first frame is shown, and rejects with the reason when it
   * cannot be drawn.
   */
  readonly ready: Promise<void>;

  /** Start playing. */
  play(): Promise<void>;

  /** Stop on the second shown. */
  pause(): void;

  /**
   * The window, in CSS pixels, in which the page shows the film pixel by pixel
   * with its controls. A layout that follows the window's width may answer
   * otherwise in another window, so ask again after a change.
   */
  page(): IAutoMoviePlayback.ISize;

  /**
   * Hear every frame that is shown from now on, until the returned function is
   * called.
   */
  presented(
    listener: (frame: IAutoMoviePlayback.IFrame) => void,
  ): () => void;
}

/** Parts of a page's playback. */
export namespace IAutoMoviePlayback {
  /** A window that declares its playback. */
  export interface IHost {
    /** The playback of the film on the page. */
    __automoviePlayback?: IAutoMoviePlayback;
  }

  /** Width and height in pixels. */
  export interface ISize {
    /** Pixels across. */
    readonly width: number;

    /** Pixels down. */
    readonly height: number;
  }

  /** One frame that the page has shown. */
  export interface IFrame {
    /** The film second of its picture. */
    readonly mediaTime: number;

    /** Seconds on the page's clock, `performance.now()`, when it was shown. */
    readonly wallTime: number;
  }
}
