export interface IReadCheckOptionsResult {
  module: string;
  explicitModule: boolean;
  subjects: string[];
  only: string[];
  require: string | null;
  run: boolean;
  json: boolean;
}
