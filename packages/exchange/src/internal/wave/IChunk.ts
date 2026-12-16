/**
 * One RIFF chunk body: its byte offset in the file and its declared size.
 */
export interface IChunk {
  offset: number;
  size: number;
}
