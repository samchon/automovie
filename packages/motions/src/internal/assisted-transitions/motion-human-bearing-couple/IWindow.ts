/**
 * The hold's window, action seconds: the hands leave at `reach`, hold from
 * `start` to `end`, and are back at `back`.
 */
export interface IWindow {
  reach: number;
  start: number;
  end: number;
  back: number;
}
