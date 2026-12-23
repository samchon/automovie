# `@automovie/evidence`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Work out a film's story and screenplay without losing anything on the way. This package configures [Evidence](https://github.com/wrtnlabs/evidence) to check that settings, treatments, scripts, screenplay and code cite each other, and to name each subject, event or scene that nothing uses.

The public declarations use claim and configuration types from `@wrtnlabs/evidence`. Installing this package also installs that dependency. Creating a configuration does not load the external checker or run its parsers.

By default the integration reads production-supplied resources under `docs/contracts/development` and `docs/contracts/story`. The optional `skills` setting selects an existing external resource root.

See the [API reference](https://automovie.dev/api/modules/_automovie_evidence.html) for configuration options.
